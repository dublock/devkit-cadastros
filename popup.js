import { generators } from './generators.js';
import { formatJson, formatXml } from './formatters.js';

const tabs = Array.from(document.querySelectorAll('[role="tab"]'));

function selectTab(next) {
  for (const tab of tabs) {
    const active = tab === next;
    tab.setAttribute('aria-selected', String(active));
    tab.tabIndex = active ? 0 : -1;
    document.getElementById(tab.getAttribute('aria-controls')).hidden = !active;
  }
}

for (const [index, tab] of tabs.entries()) {
  tab.addEventListener('click', () => selectTab(tab));
  tab.addEventListener('keydown', event => {
    const destinations = {
      ArrowLeft: (index + tabs.length - 1) % tabs.length,
      ArrowRight: (index + 1) % tabs.length,
      Home: 0,
      End: tabs.length - 1
    };
    if (!Object.hasOwn(destinations, event.key)) return;

    event.preventDefault();
    const next = tabs[destinations[event.key]];
    selectTab(next);
    next.focus();
  });
}

function setStatus(status, message, isError = false) {
  status.textContent = message;
  status.toggleAttribute('data-error', isError);
}

async function copyText(text, status, message) {
  try {
    await navigator.clipboard.writeText(text);
    setStatus(status, message);
  } catch {
    setStatus(status, 'Falha ao copiar. Selecione e copie o texto.', true);
  }
}

const generatorForm = document.getElementById('generate-form');
const generatorType = document.getElementById('generator-type');
const quantityInput = document.getElementById('quantity');
const punctuation = document.getElementById('punctuation');
const generatorNote = document.getElementById('generator-note');
const generatorError = document.getElementById('generator-error');
const resultTitle = document.getElementById('result-title');
const results = document.getElementById('results');
const copyAll = document.getElementById('copy-all');
const generatorStatus = document.getElementById('generator-status');
const copyIcon = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M16 1H4a2 2 0 0 0-2 2v14h2V3h12V1Zm3 4H8a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2Zm0 16H8V7h11v14Z"/></svg>';

let rawValues = [];
let displayedValues = [];

function createResultRow(value, number, label) {
  const row = document.createElement('li');
  row.className = 'result-row';

  const input = document.createElement('input');
  input.className = 'result-value';
  input.readOnly = true;
  input.value = value;
  input.setAttribute('aria-label', label + ' ' + number);
  input.addEventListener('click', () => input.select());

  const button = document.createElement('button');
  button.className = 'button secondary copy-icon';
  button.type = 'button';
  button.setAttribute('aria-label', 'Copiar ' + label + ' ' + number);
  button.innerHTML = copyIcon;
  button.addEventListener('click', () => copyText(value, generatorStatus, 'Copiado.'));

  row.append(input, button);
  return row;
}

function renderResults() {
  const generator = generators[generatorType.value];
  displayedValues = punctuation.checked && generator.mask ? rawValues.map(generator.mask) : rawValues;
  resultTitle.textContent = 'Resultados (' + displayedValues.length + ')';
  results.replaceChildren(...displayedValues.map((value, index) =>
    createResultRow(value, index + 1, generator.label)));
  copyAll.disabled = displayedValues.length === 0;
}

function generate(announce = true) {
  setStatus(generatorStatus, '');
  const quantity = quantityInput.valueAsNumber;
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > 500) {
    quantityInput.setAttribute('aria-invalid', 'true');
    generatorError.textContent = 'Informe uma quantidade inteira entre 1 e 500.';
    quantityInput.focus();
    return;
  }

  generatorError.textContent = '';
  quantityInput.removeAttribute('aria-invalid');
  const generator = generators[generatorType.value];
  rawValues = Array.from({ length: quantity }, generator.generate);
  renderResults();
  if (announce) {
    setStatus(generatorStatus, quantity === 1 ? '1 resultado gerado.' : quantity + ' resultados gerados.');
  }
}

function updateGenerator() {
  const generator = generators[generatorType.value];
  punctuation.disabled = !generator.mask;
  generatorNote.textContent = generator.note || '';
  generatorNote.hidden = !generator.note;
  rawValues = [];
  renderResults();
  generate(false);
}

generatorForm.addEventListener('submit', event => {
  event.preventDefault();
  generate();
});
generatorType.addEventListener('change', updateGenerator);
punctuation.addEventListener('change', () => {
  setStatus(generatorStatus, '');
  renderResults();
});
copyAll.addEventListener('click', () => copyText(displayedValues.join('\n'), generatorStatus, 'Lista copiada.'));
updateGenerator();

const formatters = {
  json: { label: 'JSON', example: '{"nome":"Ana","ativo":true}', format: formatJson },
  xml: { label: 'XML', example: '<cadastro><nome>Ana</nome></cadastro>', format: formatXml }
};

function initFormatter(id, { label, example, format }) {
  const panel = document.getElementById(id);
  panel.append(document.getElementById('formatter-template').content.cloneNode(true));

  const form = panel.querySelector('form');
  const source = panel.querySelector('.source');
  const output = panel.querySelector('.output');
  const indent = panel.querySelector('.indent');
  const error = panel.querySelector('.formatter-error');
  const status = panel.querySelector('.status');
  const copy = panel.querySelector('[data-action="copy"]');

  panel.querySelector('.entry-label').textContent = label + ' de entrada';
  source.placeholder = example;
  error.id = id + '-error';
  source.setAttribute('aria-describedby', error.id);
  output.id = id + '-output';
  panel.querySelector('.result-label').htmlFor = output.id;

  function resetOutput() {
    source.removeAttribute('aria-invalid');
    output.value = '';
    error.textContent = '';
    copy.disabled = true;
    setStatus(status, '');
  }

  function transform(indentSize) {
    resetOutput();
    if (!source.value.trim()) {
      source.setAttribute('aria-invalid', 'true');
      error.textContent = 'Cole um conteúdo ' + label + ' para continuar.';
      source.focus();
      return;
    }

    try {
      output.value = format(source.value, indentSize);
      copy.disabled = false;
      setStatus(status, indentSize ? 'Formatado.' : 'Compactado.');
    } catch (problem) {
      source.setAttribute('aria-invalid', 'true');
      error.textContent = 'Falha ao processar ' + label + '. ' + problem.message;
    }
  }

  form.addEventListener('submit', event => {
    event.preventDefault();
    transform(Number(indent.value));
  });
  source.addEventListener('input', resetOutput);
  panel.querySelector('[data-action="compact"]').addEventListener('click', () => transform(0));
  copy.addEventListener('click', () => copyText(output.value, status, 'Resultado copiado.'));
}

for (const [id, formatter] of Object.entries(formatters)) initFormatter(id, formatter);
