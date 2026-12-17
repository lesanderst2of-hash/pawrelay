const CANONICAL_PORT_RE = /^[1-9]\d{0,4}$/;
const PORT_KEY_RE = /^([1-9]\d{0,4})\/(tcp|udp|sctp)$/;
const LOOPBACK_IPV4 = '127.0.0.1';

function isPlainObject(value) {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    return false;
  }
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

function isValidPortNumber(port) {
  return typeof port === 'number' && Number.isInteger(port) && port >= 1 && port <= 65535;
}

function parseCanonicalPort(value) {
  if (typeof value !== 'string' || !CANONICAL_PORT_RE.test(value)) {
    throw new Error('Invalid host port binding');
  }
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed < 1 || parsed > 65535) {
    throw new Error('Invalid host port binding');
  }
  return parsed;
}

function isValidUnboundPortKey(key) {
  const match = PORT_KEY_RE.exec(key);
  if (match === null) {
    return false;
  }
  const portNum = Number(match[1]);
  return Number.isInteger(portNum) && portNum >= 1 && portNum <= 65535;
}

export function loopbackPort(rows, port) {
  if (!isValidPortNumber(port)) {
    throw new Error('Invalid container port');
  }
  if (!isPlainObject(rows)) {
    throw new Error('Invalid Docker ports map');
  }

  const targetKey = `${port}/tcp`;
  let foundTarget = false;
  let targetBindings;

  for (const key of Reflect.ownKeys(rows)) {
    if (typeof key !== 'string') {
      throw new Error('Invalid Docker ports map');
    }
    const desc = Object.getOwnPropertyDescriptor(rows, key);
    if (!desc || !desc.enumerable || !('value' in desc)) {
      throw new Error('Invalid Docker ports map');
    }

    if (key === targetKey) {
      foundTarget = true;
      targetBindings = desc.value;
    } else {
      if (!isValidUnboundPortKey(key)) {
        throw new Error('Invalid Docker port entry');
      }
      if (desc.value !== null) {
        throw new Error('Unexpected live port binding');
      }
    }
  }

  if (!foundTarget || !Array.isArray(targetBindings)) {
    throw new Error('Missing requested port binding');
  }
  if (targetBindings.length !== 1 || Reflect.ownKeys(targetBindings).length !== 2) {
    throw new Error('Invalid port binding count');
  }

  const bindingDesc = Object.getOwnPropertyDescriptor(targetBindings, '0');
  if (!bindingDesc || !bindingDesc.enumerable || !('value' in bindingDesc)) {
    throw new Error('Invalid port binding entry');
  }

  const entry = bindingDesc.value;
  if (!isPlainObject(entry) || Reflect.ownKeys(entry).length !== 2) {
    throw new Error('Invalid port binding entry');
  }

  const hostIpDesc = Object.getOwnPropertyDescriptor(entry, 'HostIp');
  const hostPortDesc = Object.getOwnPropertyDescriptor(entry, 'HostPort');
  if (
    !hostIpDesc || !hostIpDesc.enumerable || !('value' in hostIpDesc) ||
    !hostPortDesc || !hostPortDesc.enumerable || !('value' in hostPortDesc)
  ) {
    throw new Error('Invalid port binding entry');
  }

  if (typeof hostIpDesc.value !== 'string' || hostIpDesc.value !== LOOPBACK_IPV4) {
    throw new Error('Invalid host IP binding');
  }

  return parseCanonicalPort(hostPortDesc.value);
}
