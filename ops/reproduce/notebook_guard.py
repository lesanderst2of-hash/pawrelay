"""Offline reproducibility validator for Jupyter nbformat v4 notebooks."""

from html.parser import HTMLParser
import re

_ANSI_ESCAPE_RE = re.compile(r"\x1b\[[0-?]*[ -/]*[@-~]")
_SCRIPT_TAG_RE = re.compile(r"<\s*script\b", re.IGNORECASE)
_FENCED_CODE_RE = re.compile(
    r"(?ms)^[ \t]*(`{3,}|~{3,})[^\n]*\n.*?^[ \t]*\1[ \t]*(?:\n|$)"
)
_INLINE_CODE_RE = re.compile(r"`+[^`\n]*`+")
_STDERR_TRACEBACK_PATTERNS = (
    re.compile(r"(?i)\btraceback\s*\(most recent call last\)"),
    re.compile(r'(?m)^[ \t]*(?:[|+][ \t]*)?File\s+"[^"\n]+",\s+line\s+\d+'),
    re.compile(
        r"(?m)^[ \t]*During handling of the above exception, "
        r"another exception occurred:"
    ),
    re.compile(
        r"(?m)^[ \t]*The above exception was the direct cause of "
        r"the following exception:"
    ),
    re.compile(r"(?m)^[ \t]*(?:Cell|Input)\s+In\[\d+\],\s+line\s+\d+"),
)

_ALLOWED_CELL_TYPES = frozenset({"code", "markdown", "raw"})
_ALLOWED_OUTPUT_TYPES = frozenset(
    {"stream", "display_data", "execute_result", "error", "update_display_data"}
)
_JS_MIME_TYPES = frozenset(
    {
        "application/javascript",
        "text/javascript",
        "application/x-javascript",
        "text/x-javascript",
        "application/ecmascript",
        "text/ecmascript",
    }
)
_HTML_LIKE_MIME_TYPES = frozenset(
    {
        "text/html",
        "application/xhtml+xml",
        "image/svg+xml",
        "text/xml",
        "application/xml",
        "text/markdown",
    }
)
_WIDGET_HTML_TAGS = frozenset({"iframe", "object", "embed", "applet"})


class _HTMLSecurityScanner(HTMLParser):
    """Scan HTML/SVG content for scripts, inline JavaScript, or external widgets."""

    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.has_script = False
        self.has_javascript = False
        self.has_widget = False

    def _inspect_tag(self, tag, attrs):
        tag_lower = tag.lower()
        if tag_lower == "script":
            self.has_script = True
        elif tag_lower in _WIDGET_HTML_TAGS:
            self.has_widget = True

        attr_map = {}
        for name, value in attrs:
            if not name:
                continue
            attr_name = name.lower().strip()
            attr_val = value or ""
            attr_map[attr_name] = attr_val

            if (
                attr_name.startswith("on")
                and len(attr_name) > 2
                and attr_name[2:].isalpha()
            ):
                self.has_javascript = True

            if "jupyter-widget" in attr_name:
                self.has_widget = True

            compact_val = re.sub(r"[\x00-\x20]+", "", attr_val).lower()
            if compact_val.startswith(
                (
                    "javascript:",
                    "vbscript:",
                    "data:text/javascript",
                    "data:application/javascript",
                    "data:text/html",
                )
            ):
                self.has_javascript = True

            lower_val = attr_val.lower()
            if "jupyter-widget" in lower_val or "vnd.jupyter.widget" in lower_val:
                self.has_widget = True

        if (
            tag_lower == "meta"
            and attr_map.get("http-equiv", "").strip().lower() == "refresh"
        ):
            content = re.sub(
                r"[\x00-\x20]+", "", attr_map.get("content", "")
            ).lower()
            if "url=javascript:" in content or "url=vbscript:" in content:
                self.has_javascript = True

    def handle_starttag(self, tag, attrs):
        self._inspect_tag(tag, attrs)

    def handle_startendtag(self, tag, attrs):
        self._inspect_tag(tag, attrs)


def _is_exact_int(value):
    return isinstance(value, int) and not isinstance(value, bool)


def _normalize_text(value):
    if isinstance(value, str):
        return value
    if isinstance(value, list) and all(isinstance(part, str) for part in value):
        return "".join(value)
    return None


def _normalize_mime(mime):
    return mime.split(";", 1)[0].strip().lower()


def _is_widget_mime(mime):
    norm = _normalize_mime(mime)
    return (
        norm.startswith("application/vnd.jupyter.widget")
        or "widget-view" in norm
        or "widget-state" in norm
        or (norm.startswith("application/vnd.") and "widget" in norm)
    )


def _is_javascript_mime(mime):
    norm = _normalize_mime(mime)
    return (
        norm in _JS_MIME_TYPES
        or norm.endswith("/javascript")
        or norm.endswith("/x-javascript")
        or norm.endswith("/ecmascript")
        or norm.endswith("+javascript")
    )


def _is_html_like_mime(mime):
    norm = _normalize_mime(mime)
    return (
        norm in _HTML_LIKE_MIME_TYPES
        or norm.endswith("+html")
        or norm.endswith("+xhtml")
        or norm.endswith("+svg")
    )


def _has_widget_metadata(meta):
    if not isinstance(meta, dict):
        return False
    for key, value in meta.items():
        if not isinstance(key, str):
            continue
        if key.lower() == "widgets" and value is not None and value is not False:
            return True
        if _is_widget_mime(key):
            return True
        if isinstance(value, dict) and _has_widget_metadata(value):
            return True
    return False


def _has_javascript_metadata(meta):
    if not isinstance(meta, dict):
        return False
    for key, value in meta.items():
        if not isinstance(key, str):
            continue
        if _is_javascript_mime(key):
            return True
        if isinstance(value, dict) and _has_javascript_metadata(value):
            return True
    return False


def _is_stderr_traceback(text):
    cleaned = _ANSI_ESCAPE_RE.sub("", text)
    return any(pattern.search(cleaned) for pattern in _STDERR_TRACEBACK_PATTERNS)


def _strip_markdown_code(text):
    without_fences = _FENCED_CODE_RE.sub("", text)
    return _INLINE_CODE_RE.sub("", without_fences)


def _scan_html_content(text, cell_num):
    if _SCRIPT_TAG_RE.search(text):
        raise ValueError(f"Cell {cell_num}: HTML script output is not allowed")

    scanner = _HTMLSecurityScanner()
    scanner.feed(text)
    scanner.close()

    if scanner.has_script:
        raise ValueError(f"Cell {cell_num}: HTML script output is not allowed")
    if scanner.has_javascript:
        raise ValueError(f"Cell {cell_num}: JavaScript output is not allowed")
    if scanner.has_widget:
        raise ValueError(f"Cell {cell_num}: external widget output is not allowed")


def _validate_mime_bundle(data, cell_num):
    if not isinstance(data, dict):
        raise ValueError(f"Cell {cell_num}: invalid output data")

    for mime, payload in data.items():
        if not isinstance(mime, str):
            raise ValueError(f"Cell {cell_num}: invalid output MIME type")
        if _is_widget_mime(mime):
            raise ValueError(
                f"Cell {cell_num}: external widget output is not allowed"
            )
        if _is_javascript_mime(mime):
            raise ValueError(
                f"Cell {cell_num}: JavaScript output is not allowed"
            )
        if _is_html_like_mime(mime):
            text = _normalize_text(payload)
            if text is None:
                raise ValueError(f"Cell {cell_num}: invalid output data")
            if _normalize_mime(mime) == "text/markdown":
                text = _strip_markdown_code(text)
            _scan_html_content(text, cell_num)


def _validate_output(output, cell_exec_count, cell_num):
    if not isinstance(output, dict):
        raise ValueError(f"Cell {cell_num}: invalid output entry")

    output_type = output.get("output_type")
    if not isinstance(output_type, str) or output_type not in _ALLOWED_OUTPUT_TYPES:
        raise ValueError(f"Cell {cell_num}: unsupported output type")

    if output_type == "error":
        raise ValueError(f"Cell {cell_num}: error output is not allowed")

    if output_type == "stream":
        stream_name = output.get("name")
        if stream_name not in {"stdout", "stderr"}:
            raise ValueError(f"Cell {cell_num}: invalid stream output")
        text = _normalize_text(output.get("text", ""))
        if text is None:
            raise ValueError(f"Cell {cell_num}: invalid stream output")
        if stream_name == "stderr" and _is_stderr_traceback(text):
            raise ValueError(
                f"Cell {cell_num}: stderr traceback is not allowed"
            )
        return

    if output_type == "execute_result":
        out_exec_count = output.get("execution_count")
        if (
            not _is_exact_int(out_exec_count)
            or not _is_exact_int(cell_exec_count)
            or out_exec_count != cell_exec_count
        ):
            raise ValueError(
                f"Cell {cell_num}: execute_result execution_count mismatch"
            )

    out_meta = output.get("metadata")
    if out_meta is not None:
        if not isinstance(out_meta, dict):
            raise ValueError(f"Cell {cell_num}: invalid output metadata")
        if _has_widget_metadata(out_meta):
            raise ValueError(
                f"Cell {cell_num}: external widget output is not allowed"
            )
        if _has_javascript_metadata(out_meta):
            raise ValueError(
                f"Cell {cell_num}: JavaScript output is not allowed"
            )

    if "data" in output:
        _validate_mime_bundle(output["data"], cell_num)


def validate(nb):
    """Validate an already-loaded Jupyter notebook dict for offline reproducibility.

    Returns the number of executed nonempty code cells, or raises ValueError
    with a generic cause and cell number on failure.
    """
    if not isinstance(nb, dict):
        raise ValueError("Invalid notebook: expected a dictionary")

    if not _is_exact_int(nb.get("nbformat")) or nb["nbformat"] != 4:
        raise ValueError("Unsupported nbformat: expected 4")

    nb_meta = nb.get("metadata")
    if nb_meta is not None:
        if not isinstance(nb_meta, dict):
            raise ValueError("Invalid notebook metadata")
        if _has_widget_metadata(nb_meta):
            raise ValueError("Notebook contains external widget metadata")

    cells = nb.get("cells")
    if not isinstance(cells, list):
        raise ValueError("Invalid notebook: cells must be a list")

    executed_code_cells = 0

    for idx, cell in enumerate(cells):
        cell_num = idx + 1
        if not isinstance(cell, dict):
            raise ValueError(f"Cell {cell_num}: invalid cell structure")

        cell_type = cell.get("cell_type")
        if not isinstance(cell_type, str) or cell_type not in _ALLOWED_CELL_TYPES:
            raise ValueError(f"Cell {cell_num}: unsupported cell type")

        cell_meta = cell.get("metadata")
        if cell_meta is not None:
            if not isinstance(cell_meta, dict):
                raise ValueError(f"Cell {cell_num}: invalid cell metadata")
            if _has_widget_metadata(cell_meta):
                raise ValueError(
                    f"Cell {cell_num}: external widget metadata is not allowed"
                )

        if "source" in cell:
            source_text = _normalize_text(cell["source"])
            if source_text is None:
                raise ValueError(f"Cell {cell_num}: invalid cell source")
        else:
            source_text = ""

        if cell_type == "markdown":
            _scan_html_content(_strip_markdown_code(source_text), cell_num)
            continue

        if cell_type == "raw":
            _scan_html_content(source_text, cell_num)
            continue

        is_nonempty = bool(source_text.strip())
        exec_count = cell.get("execution_count")

        if is_nonempty:
            expected_count = executed_code_cells + 1
            if not _is_exact_int(exec_count) or exec_count != expected_count:
                raise ValueError(
                    f"Cell {cell_num}: invalid or non-consecutive execution_count"
                )
            executed_code_cells += 1
        else:
            if exec_count is not None:
                raise ValueError(
                    f"Cell {cell_num}: empty code cell must not have an execution_count"
                )

        if "outputs" in cell:
            outputs = cell["outputs"]
            if not isinstance(outputs, list):
                raise ValueError(f"Cell {cell_num}: invalid outputs")
        else:
            outputs = []

        for output in outputs:
            _validate_output(output, exec_count, cell_num)

    if executed_code_cells == 0:
        raise ValueError("Notebook must contain at least one nonempty code cell")

    return executed_code_cells
