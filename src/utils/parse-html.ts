import { parseHTML } from 'linkedom';
import { parse, type TreeAdapter, type TreeAdapterTypeMap, type Token } from 'parse5';

const HTML_NS = 'http://www.w3.org/1999/xhtml';

// The nodes parse5 builds here: linkedom's, typed as the DOM's
type Types = TreeAdapterTypeMap<
	Node,
	ParentNode & Node,
	ChildNode,
	Document,
	DocumentFragment,
	Element,
	Comment,
	Text,
	HTMLTemplateElement,
	DocumentType
>;

// A parse5 tree adapter that builds a linkedom document, so pages are parsed the way
// browsers parse them (parse5 follows the HTML spec) and come out as standard DOM nodes
function linkedomTreeAdapter(): TreeAdapter<Types> {
	let doc: Document;
	// What parse5 gave for each element; parse5 reads them back while it builds the tree
	const namespaces = new WeakMap<Element, string>();
	const tagNames = new WeakMap<Element, string>();
	// <template> content stays out of the tree, as in browsers, so selectors don't match it
	const templates = new WeakMap<HTMLTemplateElement, DocumentFragment>();
	const modes = new WeakMap<Document, Parameters<TreeAdapter['setDocumentMode']>[1]>();
	const text = (data: string) => doc.createTextNode(data);
	return {
		createDocument() {
			doc = (parseHTML('') as unknown as { document: Document }).document;
			while (doc.firstChild) doc.removeChild(doc.firstChild);
			return doc;
		},
		createDocumentFragment: () => doc.createDocumentFragment(),
		createElement(tagName: string, namespaceURI: string, attrs: Token.Attribute[]) {
			const el = namespaceURI === HTML_NS ? doc.createElement(tagName) : doc.createElementNS(namespaceURI, tagName);
			for (const a of attrs) el.setAttribute(a.prefix ? `${a.prefix}:${a.name}` : a.name, a.value);
			namespaces.set(el, namespaceURI);
			tagNames.set(el, tagName);
			return el;
		},
		createCommentNode: (data: string) => doc.createComment(data),
		createTextNode: text,
		appendChild: (parent, node) => void parent.appendChild(node),
		insertBefore: (parent, node, ref) => void parent.insertBefore(node, ref),
		setTemplateContent: (template, content) => void templates.set(template, content),
		getTemplateContent: (template) => templates.get(template)!,
		setDocumentType() {}, // The doctype isn't needed for scraping
		setDocumentMode: (d, mode) => void modes.set(d, mode),
		getDocumentMode: (d) => modes.get(d)!,
		detachNode: (node) => void node.parentNode?.removeChild(node),
		insertText(parent, data) {
			const last = parent.lastChild;
			if (last?.nodeType === 3) (last as Text).data += data;
			else parent.appendChild(text(data));
		},
		insertTextBefore(parent, data, ref) {
			const prev = ref.previousSibling;
			if (prev?.nodeType === 3) (prev as Text).data += data;
			else parent.insertBefore(text(data), ref);
		},
		adoptAttributes(el, attrs) {
			for (const a of attrs) if (!el.hasAttribute(a.name)) el.setAttribute(a.name, a.value);
		},
		getFirstChild: (node) => node.firstChild as ChildNode | null,
		getChildNodes: (node) => Array.from(node.childNodes),
		getParentNode: (node) => node.parentNode as (ParentNode & Node) | null,
		getAttrList: (el) => Array.from(el.attributes, (a) => ({ name: a.name, value: a.value })),
		getTagName: (el) => tagNames.get(el) ?? el.localName,
		getNamespaceURI: (el) => (namespaces.get(el) ?? HTML_NS) as ReturnType<TreeAdapter['getNamespaceURI']>,
		getTextNodeContent: (node) => node.data,
		getCommentNodeContent: (node) => node.data,
		getDocumentTypeNodeName: (node) => node.name,
		getDocumentTypeNodePublicId: (node) => node.publicId,
		getDocumentTypeNodeSystemId: (node) => node.systemId,
		isTextNode: (node): node is Text => node.nodeType === 3,
		isCommentNode: (node): node is Comment => node.nodeType === 8,
		isDocumentTypeNode: (node): node is DocumentType => node.nodeType === 10,
		isElementNode: (node): node is Element => node.nodeType === 1,
		setNodeSourceCodeLocation() {},
		getNodeSourceCodeLocation: () => undefined,
		updateNodeSourceCodeLocation() {},
	};
}

// Parse a whole HTML page into a DOM document
export function parseHtml(html: string): Document {
	return parse(html, { treeAdapter: linkedomTreeAdapter() });
}
