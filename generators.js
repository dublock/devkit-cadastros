const DIGITS = '0123456789';
const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const FIRST_NAMES = ['Alice', 'Bruno', 'Camila', 'Diego', 'Elisa', 'Felipe', 'Helena', 'João', 'Larissa', 'Lucas', 'Thiago', 'Yasmin'];
const LAST_NAMES = ['Almeida', 'Barros', 'Costa', 'Lima', 'Martins', 'Mendes', 'Oliveira', 'Rocha', 'Santos', 'Souza'];
const AREA_CODES = ['11', '19', '21', '27', '31', '41', '48', '51', '61', '62', '71', '81', '85', '91', '92', '98'];

function pick(items) {
  const value = new Uint32Array(1);
  const limit = 2 ** 32 - (2 ** 32 % items.length);
  do {
    crypto.getRandomValues(value);
  } while (value[0] >= limit);
  return items[value[0] % items.length];
}

function randomCharacters(length, alphabet = DIGITS) {
  return Array.from({ length }, () => pick(alphabet)).join('');
}

function weightedSum(value, weightAt) {
  return Array.from(value).reduce((sum, character, index) => {
    return sum + (character.charCodeAt(0) - 48) * weightAt(index);
  }, 0);
}

function mod11(sum) {
  const remainder = sum % 11;
  return remainder < 2 ? 0 : 11 - remainder;
}

function cpf() {
  let number;
  do {
    number = randomCharacters(9);
  } while (/^(\d)\1+$/.test(number));
  number += mod11(weightedSum(number, index => 10 - index));
  return number + mod11(weightedSum(number, index => 11 - index));
}

export function withCnpjCheckDigits(base) {
  let number = base;
  for (let length = 12; length <= 13; length++) {
    number += mod11(weightedSum(number, index => 2 + (length - 1 - index) % 8));
  }
  return number;
}

function cnpj(alpha) {
  const root = randomCharacters(8, alpha ? DIGITS + LETTERS : DIGITS);
  const base = alpha && !/[A-Z]/.test(root) ? pick(LETTERS) + root.slice(1) : root;
  return withCnpjCheckDigits(base + '0001');
}

function cnh() {
  while (true) {
    const base = randomCharacters(9);
    if (/^(\d)\1+$/.test(base)) continue;

    const first = weightedSum(base, index => 9 - index) % 11;
    const second = weightedSum(base, index => 1 + index) % 11;
    const last = second === 10 ? 0 : second - (first === 10 ? 2 : 0);
    // Skip bases whose correction would produce a negative digit.
    if (last >= 0) return base + (first === 10 ? 0 : first) + last;
  }
}

function rg() {
  const base = pick('123456789') + randomCharacters(7);
  const digit = (11 - weightedSum(base, index => index + 2) % 11) % 11;
  return base + (digit === 10 ? 'X' : digit);
}

function fullName() {
  return pick(FIRST_NAMES) + ' ' + pick(LAST_NAMES);
}

function email() {
  const name = fullName().normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().replace(' ', '.');
  return name + '.' + randomCharacters(6) + '@example.com';
}

const cnpjMask = value => value.replace(/^(.{2})(.{3})(.{3})(.{4})(.{2})$/, '$1.$2.$3/$4-$5');

export const generators = {
  uuid: { label: 'UUID v4', generate: () => crypto.randomUUID() },
  cpf: { label: 'CPF', generate: cpf, mask: value => value.replace(/^(...)(...)(...)(..)$/, '$1.$2.$3-$4') },
  cnpj: { label: 'CNPJ numérico', generate: () => cnpj(false), mask: cnpjMask },
  'cnpj-alpha': { label: 'CNPJ alfanumérico', generate: () => cnpj(true), mask: cnpjMask },
  cnh: { label: 'CNH', generate: cnh },
  rg: {
    label: 'RG (SP)',
    generate: rg,
    mask: value => value.replace(/^(..)(...)(...)(.)$/, '$1.$2.$3-$4'),
    note: 'Padrão SSP-SP, com dígito verificador.'
  },
  'plate-mercosul': {
    label: 'Placa Mercosul',
    generate: () => randomCharacters(3, LETTERS) + pick(DIGITS) + pick(LETTERS) + randomCharacters(2)
  },
  'plate-old': {
    label: 'Placa antiga',
    generate: () => randomCharacters(3, LETTERS) + randomCharacters(4),
    mask: value => value.slice(0, 3) + '-' + value.slice(3)
  },
  cep: {
    label: 'CEP',
    generate: () => randomCharacters(8),
    mask: value => value.slice(0, 5) + '-' + value.slice(5),
    note: 'CEP sintético para testar o formato, sem consulta de endereço.'
  },
  name: { label: 'Nome completo', generate: fullName },
  email: { label: 'E-mail', generate: email },
  phone: {
    label: 'Celular com DDD',
    generate: () => pick(AREA_CODES) + '9' + randomCharacters(8),
    mask: value => value.replace(/^(..)(.....)(....)$/, '($1) $2-$3')
  }
};
