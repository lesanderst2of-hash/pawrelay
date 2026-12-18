"""Strict JSON parity classification using Python 3.10 stdlib."""

import json
import math
from decimal import Decimal, InvalidOperation
from typing import Any, NoReturn

__all__ = ["classify"]


def _reject_constant(_value: str) -> NoReturn:
    raise ValueError("Non-finite JSON constant is not allowed")


def _parse_object_pairs(pairs: list[tuple[str, Any]]) -> dict[str, Any]:
    obj: dict[str, Any] = {}
    for key, value in pairs:
        if key in obj:
            raise ValueError("Duplicate JSON object key")
        obj[key] = value
    return obj


def _parse_int(raw_num: str) -> int:
    try:
        return int(raw_num)
    except ValueError:
        raise ValueError("Invalid JSON integer") from None


def _parse_float(raw_num: str) -> Decimal:
    # Compare JSON decimals without binary rounding. Reject values outside the
    # finite floating-point range supported by the model and browser runtime.
    try:
        if not math.isfinite(float(raw_num)):
            raise ValueError("Non-finite JSON float")
        return Decimal(raw_num)
    except (OverflowError, InvalidOperation):
        raise ValueError("Invalid JSON float") from None


def _validate_no_surrogates(root: Any) -> None:
    stack: list[Any] = [root]
    while stack:
        node = stack.pop()
        node_type = type(node)
        if node_type is str:
            try:
                node.encode("utf-8", errors="strict")
            except UnicodeEncodeError:
                raise ValueError("Invalid surrogate in JSON string") from None
        elif node_type is dict:
            for key, value in node.items():
                try:
                    key.encode("utf-8", errors="strict")
                except UnicodeEncodeError:
                    raise ValueError("Invalid surrogate in JSON key") from None
                stack.append(value)
        elif node_type is list:
            stack.extend(node)


def parse(raw: bytes) -> dict[str, Any] | list[Any]:
    if not isinstance(raw, bytes):
        raise ValueError("Input must be bytes")
    try:
        text = raw.decode("utf-8", errors="strict")
    except UnicodeDecodeError:
        raise ValueError("Input must be valid UTF-8") from None

    if text.startswith("\ufeff"):
        raise ValueError("UTF-8 BOM is not allowed")

    try:
        parsed = json.loads(
            text,
            strict=True,
            object_pairs_hook=_parse_object_pairs,
            parse_float=_parse_float,
            parse_int=_parse_int,
            parse_constant=_reject_constant,
        )
    except json.JSONDecodeError:
        raise ValueError("Invalid JSON syntax") from None
    except RecursionError:
        raise ValueError("JSON nesting too deep") from None

    if type(parsed) is not dict and type(parsed) is not list:
        raise ValueError("Top-level JSON value must be an object or array")

    _validate_no_surrogates(parsed)
    return parsed


def _values_equal(left: Any, right: Any) -> bool:
    stack: list[tuple[Any, Any]] = [(left, right)]
    while stack:
        a, b = stack.pop()
        type_a = type(a)
        if type_a is not type(b):
            return False
        if type_a is dict:
            if len(a) != len(b) or a.keys() != b.keys():
                return False
            for key in a:
                stack.append((a[key], b[key]))
        elif type_a is list:
            if len(a) != len(b):
                return False
            for item_a, item_b in zip(a, b):
                stack.append((item_a, item_b))
        else:
            if a != b:
                return False
    return True


def _is_valid_environment_dict(value: Any) -> bool:
    if type(value) is not dict or not value:
        return False
    return all(type(v) is str and bool(v.strip()) for v in value.values())


def _is_environment_only_diff(expected_data: Any, actual_data: Any) -> bool:
    if type(expected_data) is not dict or type(actual_data) is not dict:
        return False
    if "environment" not in expected_data or "environment" not in actual_data:
        return False

    expected_env = expected_data["environment"]
    actual_env = actual_data["environment"]
    if not (
        _is_valid_environment_dict(expected_env)
        and _is_valid_environment_dict(actual_env)
    ):
        return False
    if expected_env.keys() != actual_env.keys():
        return False

    if (
        len(expected_data) != len(actual_data)
        or expected_data.keys() != actual_data.keys()
    ):
        return False

    for key in expected_data:
        if key == "environment":
            continue
        if not _values_equal(expected_data[key], actual_data[key]):
            return False
    return True


def classify(
    expected: bytes,
    actual: bytes,
    allow_environment: bool = False,
) -> str:
    """Classify parity between two strict UTF-8 JSON object/array byte payloads."""
    if not isinstance(expected, bytes) or not isinstance(actual, bytes):
        raise ValueError("Inputs must be bytes")
    if not isinstance(allow_environment, bool):
        raise ValueError("allow_environment must be a bool")

    expected_data = parse(expected)
    actual_data = parse(actual)

    if expected == actual:
        return "exact"

    if _values_equal(expected_data, actual_data):
        return "format"

    if allow_environment and _is_environment_only_diff(expected_data, actual_data):
        return "environment"

    return "drift"
