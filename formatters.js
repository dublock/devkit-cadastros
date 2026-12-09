export function formatJson(source, indentSize) {
  JSON.parse(source);
  // Keep the original tokens so large integers, escapes and repeated keys survive.
  const tokens = source.match(/"(?:[^"\\]|\\[\s\S])*"|[^\s{}\[\]:,"]+|[{}\[\]:,]/g);
  if (!indentSize) return tokens.join('');

  const indent = ' '.repeat(indentSize);
  let depth = 0;
  const newline = () => '\n' + indent.repeat(depth);

  return tokens.map((token, index) => {
    switch (token) {
      case '{':
      case '[':
        depth++;
        return token + (tokens[index + 1] === (token === '{' ? '}' : ']') ? '' : newline());
      case '}':
      case ']':
        depth--;
        return (tokens[index - 1] === (token === '}' ? '{' : '[') ? '' : newline()) + token;
      case ',':
        return token + newline();
      case ':':
        return ': ';
      default:
        return token;
    }
  }).join('');
}

// Tokenize the original XML after browser validation. Quotes, comments and processing
// instructions inside a DTD are consumed as units, so their delimiters stay intact.
const XML_TOKEN = /<!--[\s\S]*?-->|<!\[CDATA\[[\s\S]*?\]\]>|<\?[\s\S]*?\?>|<!DOCTYPE(?:[^"'\[>]|"[^"]*"|'[^']*')*(?:\[(?:<!--[\s\S]*?-->|<\?[\s\S]*?\?>|"[^"]*"|'[^']*'|[^"'\]<]|<(?![?!])|<!(?!--))*\][ \t\r\n]*)?>|<\/(?:[^>]+)>|<(?:[^"'<>]|"[^"]*"|'[^']*')+>|[^<]+/gy;
const XML_WHITESPACE = /^[\x20\t\r\n]*$/;
const XML_NS = 'http://www.w3.org/XML/1998/namespace';
const PARSER_ERROR_NS = 'http://www.mozilla.org/newlayout/xml/parsererror.xml';

function readXmlTree(source, document) {
  const walker = document.createTreeWalker(document, NodeFilter.SHOW_ELEMENT);
  const root = { children: [] };
  const stack = [root];
  XML_TOKEN.lastIndex = 0;

  let match;
  let end = 0;
  while ((match = XML_TOKEN.exec(source))) {
    end = XML_TOKEN.lastIndex;
    const [text] = match;
    const parent = stack.at(-1);

    if (text.startsWith('</')) {
      stack.pop().close = text;
    } else if (/^<[^!?]/.test(text)) {
      const element = walker.nextNode();
      const name = text.match(/^<([^\t\r\n />]+)/)[1];
      if (element?.tagName !== name) throw new Error('Estrutura XML incompatível com o formatador.');
      const space = element.getAttributeNS(XML_NS, 'space');
      const branch = {
        text,
        children: [],
        preserve: space === 'preserve' || (space !== 'default' && parent.preserve)
      };
      parent.children.push(branch);
      if (!text.endsWith('/>')) stack.push(branch);
    } else {
      const significant = text.startsWith('<![CDATA[') || (!text.startsWith('<') && !XML_WHITESPACE.test(text));
      parent.children.push({ text, significant });
    }
  }

  if (end !== source.length || stack.length !== 1 || walker.nextNode()) {
    throw new Error('Estrutura XML incompatível com o formatador.');
  }
  return root.children;
}

function renderXml(nodes, indent) {
  const output = [];
  const stack = [{ nodes, index: 0, depth: 0, inline: false }];

  while (stack.length) {
    const frame = stack.at(-1);
    if (frame.index === frame.nodes.length) {
      stack.pop();
      if (frame.close) {
        if (!frame.inline && indent) output.push('\n', indent.repeat(frame.depth - 1));
        output.push(frame.close);
      }
      continue;
    }

    const node = frame.nodes[frame.index++];
    if (!frame.inline && XML_WHITESPACE.test(node.text)) continue;
    if (!frame.inline && indent && output.length) output.push('\n', indent.repeat(frame.depth));
    output.push(node.text);

    if (node.close) {
      const inline = frame.inline || node.preserve ||
        node.children.every(child => !child.text.startsWith('<')) ||
        node.children.some(child => child.significant);
      stack.push({ nodes: node.children, index: 0, depth: frame.depth + 1, inline, close: node.close });
    }
  }
  return output.join('');
}

export function formatXml(source, indentSize) {
  const bom = source.startsWith('\uFEFF') ? '\uFEFF' : '';
  const xml = source.slice(bom.length);
  const document = new DOMParser().parseFromString(xml, 'application/xml');
  const error = document.getElementsByTagNameNS(PARSER_ERROR_NS, 'parsererror')[0];
  if (error) {
    const detail = error.querySelector('div')?.textContent.trim();
    throw new Error(detail || 'Confira as tags e a estrutura do documento.');
  }
  return bom + renderXml(readXmlTree(xml, document), ' '.repeat(indentSize));
}
