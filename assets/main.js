import { posts as generatedPosts } from './posts.generated.js';
const postEntries = {};
for (const post of generatedPosts) {
    postEntries[`${post.title}.md`] = {
        kind: 'file',
        content: [
            `# ${post.title}`,
            '',
            `date: ${post.date}`,
            `category: ${post.category}`,
            `tags: ${post.tags.join(', ')}`,
            '',
            post.content
        ].join('\n')
    };
}
const fileSystem = {
    kind: 'directory',
    entries: {
        'README.txt': {
            kind: 'file',
            content: [
                'r4uzn terminal blog',
                '',
                'This space is a command-line archive for security research.',
                `${generatedPosts.length} public posts are available. Start with these commands:`,
                '',
                '  whoami',
                '  ls posts',
                '  cat "posts/<title>.md"',
                '  help'
            ].join('\n')
        },
        notes: { kind: 'directory', entries: {} },
        posts: { kind: 'directory', entries: postEntries },
        projects: { kind: 'directory', entries: {} }
    }
};
const commands = ['help', 'ls', 'cd', 'cat', 'pwd', 'whoami', 'clear', 'history', 'tree'];
const app = document.querySelector('#app');
if (!app)
    throw new Error('Missing #app root');
app.innerHTML = [
    '<main class="terminal" aria-label="r4uzn terminal blog">',
    '<section id="terminal-output" class="terminal-output" role="log" aria-live="polite"></section>',
    '<form id="terminal-form" class="terminal-input-row" autocomplete="off">',
    '<label class="sr-only" for="terminal-input">Terminal command</label>',
    '<span id="terminal-prompt" class="terminal-prompt" aria-hidden="true"></span>',
    '<input id="terminal-input" class="terminal-input" type="text" inputmode="text" ',
    'autocapitalize="none" autocomplete="off" spellcheck="false" aria-label="Terminal command" />',
    '<button class="sr-only" type="submit" tabindex="-1">Run command</button>',
    '</form>',
    '</main>'
].join('');
function required(selector) {
    const element = document.querySelector(selector);
    if (!element)
        throw new Error('Missing element: ' + selector);
    return element;
}
const terminal = required('.terminal');
const output = required('#terminal-output');
const form = required('#terminal-form');
const prompt = required('#terminal-prompt');
const input = required('#terminal-input');
let cwd = [];
const history = [];
let historyIndex = 0;
function shellPath() {
    return cwd.length === 0 ? '~' : '~/' + cwd.join('/');
}
function fullPath(parts) {
    return '/home/rauzn' + (parts.length ? '/' + parts.join('/') : '');
}
function updatePrompt() {
    renderPrompt(prompt, shellPath());
}
function renderPrompt(element, path) {
    const identity = document.createElement('span');
    identity.className = 'prompt-identity';
    identity.textContent = 'rauzn@r4uzn';
    const separator = document.createElement('span');
    separator.className = 'prompt-separator';
    separator.textContent = ':';
    const location = document.createElement('span');
    location.className = 'prompt-path';
    location.textContent = path;
    const symbol = document.createElement('span');
    symbol.className = 'prompt-symbol';
    symbol.textContent = '$';
    element.replaceChildren(identity, separator, location, symbol);
}
function appendLine(text = '', tone = 'normal') {
    const line = document.createElement('div');
    line.className = 'terminal-line terminal-line--' + tone;
    line.textContent = text;
    output.append(line);
}
function appendCommand(command) {
    const line = document.createElement('div');
    line.className = 'terminal-line terminal-command-line';
    const oldPrompt = document.createElement('span');
    oldPrompt.className = 'terminal-prompt';
    renderPrompt(oldPrompt, shellPath());
    const text = document.createElement('span');
    text.className = 'terminal-command';
    text.textContent = command;
    line.append(oldPrompt, document.createTextNode(' '), text);
    output.append(line);
}
function scrollDown() {
    requestAnimationFrame(() => {
        terminal.scrollTop = terminal.scrollHeight;
    });
}
function tokenize(value) {
    const result = [];
    const pattern = /"([^"]*)"|'([^']*)'|([^\s]+)/g;
    let match;
    while ((match = pattern.exec(value)) !== null) {
        result.push(match[1] ?? match[2] ?? match[3] ?? '');
    }
    return result;
}
function resolvePath(value = '.') {
    const fromRoot = value.startsWith('/') || value === '~' || value.startsWith('~/');
    const result = fromRoot ? [] : [...cwd];
    const clean = value.replace(/^~(?=\/|$)/, '').replace(/^\/+/, '');
    for (const part of clean.split('/')) {
        if (!part || part === '.')
            continue;
        if (part === '..')
            result.pop();
        else
            result.push(part);
    }
    return result;
}
function locateNode(parts) {
    let node = fileSystem;
    const canonicalPath = [];
    for (const part of parts) {
        if (node.kind !== 'directory')
            return undefined;
        const key = Object.keys(node.entries).find((name) => name.toLowerCase() === part.toLowerCase());
        if (!key)
            return undefined;
        const next = node.entries[key];
        if (!next)
            return undefined;
        canonicalPath.push(key);
        node = next;
    }
    return { node, path: canonicalPath };
}
function findNode(parts) {
    return locateNode(parts)?.node;
}
function ls(path) {
    const parts = resolvePath(path ?? '.');
    const located = locateNode(parts);
    if (!located) {
        return { lines: [{ text: "ls: cannot access '" + (path ?? '.') + "': No such file or directory", tone: 'error' }] };
    }
    const node = located.node;
    if (node.kind === 'file')
        return { lines: [{ text: located.path[located.path.length - 1] ?? path ?? '' }] };
    const entries = Object.entries(node.entries).sort(([aName, a], [bName, b]) => {
        if (a.kind !== b.kind)
            return a.kind === 'directory' ? -1 : 1;
        return aName.localeCompare(bName);
    });
    if (!entries.length)
        return { lines: [{ text: '(empty)', tone: 'muted' }] };
    return {
        lines: entries.map(([name, child]) => ({
            text: name + (child.kind === 'directory' ? '/' : ''),
            tone: child.kind === 'directory' ? 'directory' : 'normal'
        }))
    };
}
function cd(path = '~') {
    const parts = resolvePath(path);
    const located = locateNode(parts);
    if (!located)
        return { lines: [{ text: 'cd: ' + path + ': No such file or directory', tone: 'error' }] };
    if (located.node.kind !== 'directory')
        return { lines: [{ text: 'cd: ' + path + ': Not a directory', tone: 'error' }] };
    cwd = located.path;
    updatePrompt();
    return {};
}
function cat(path) {
    if (!path)
        return { lines: [{ text: 'cat: missing file operand', tone: 'error' }] };
    const node = findNode(resolvePath(path));
    if (!node)
        return { lines: [{ text: 'cat: ' + path + ': No such file or directory', tone: 'error' }] };
    if (node.kind === 'directory')
        return { lines: [{ text: 'cat: ' + path + ': Is a directory', tone: 'error' }] };
    return { lines: node.content.split('\n').map((text) => ({ text })) };
}
function makeTree(directory, prefix = '') {
    const entries = Object.entries(directory.entries).sort(([a], [b]) => a.localeCompare(b));
    const lines = [];
    entries.forEach(([name, node], index) => {
        const last = index === entries.length - 1;
        lines.push({
            text: prefix + (last ? '└── ' : '├── ') + name + (node.kind === 'directory' ? '/' : ''),
            tone: node.kind === 'directory' ? 'directory' : 'normal'
        });
        if (node.kind === 'directory')
            lines.push(...makeTree(node, prefix + (last ? '    ' : '│   ')));
    });
    return lines;
}
function execute(name, args) {
    switch (name) {
        case 'help':
            return {
                lines: [
                    { text: 'Available commands', tone: 'accent' },
                    { text: '  help             show this command list' },
                    { text: '  ls [path]        list files and directories' },
                    { text: '  cd [path]        change directory' },
                    { text: '  cat <file>       print a text file' },
                    { text: '  pwd              print current directory' },
                    { text: '  whoami           show profile identity' },
                    { text: '  history          show command history' },
                    { text: '  tree             show the file tree' },
                    { text: '  clear            clear the terminal' },
                    { text: '' },
                    { text: 'Use ↑/↓ for history and Tab for completion.', tone: 'muted' }
                ]
            };
        case 'ls': return ls(args[0]);
        case 'cd': return cd(args[0]);
        case 'cat': return cat(args[0]);
        case 'pwd': return { lines: [{ text: fullPath(cwd) }] };
        case 'whoami': return { lines: [{ text: 'Name :  Sungmin Kang', tone: 'accent' }] };
        case 'history':
            return { lines: history.map((entry, index) => ({ text: String(index + 1).padStart(3, ' ') + '  ' + entry })) };
        case 'tree': return { lines: [{ text: '.', tone: 'directory' }, ...makeTree(fileSystem)] };
        case 'clear': return { clear: true };
        default: return { lines: [{ text: name + ': command not found', tone: 'error' }] };
    }
}
function render(result) {
    if (result.clear) {
        output.replaceChildren();
        return;
    }
    result.lines?.forEach((line) => appendLine(line.text, line.tone ?? 'normal'));
}
function submit(raw) {
    const value = raw.trim();
    appendCommand(value);
    if (!value)
        return scrollDown();
    history.push(value);
    historyIndex = history.length;
    const [name = '', ...args] = tokenize(value);
    render(execute(name.toLowerCase(), args));
    scrollDown();
}
function complete() {
    const cursor = input.selectionStart ?? input.value.length;
    const before = input.value.slice(0, cursor);
    const start = Math.max(before.lastIndexOf(' '), before.lastIndexOf('\t')) + 1;
    const fragment = before.slice(start);
    let candidates;
    if (start === 0) {
        const lowered = fragment.toLowerCase();
        candidates = commands.filter((name) => name.startsWith(lowered));
    }
    else {
        const slashIndex = fragment.lastIndexOf('/');
        const directoryPrefix = slashIndex >= 0 ? fragment.slice(0, slashIndex + 1) : '';
        const nameFragment = fragment.slice(slashIndex + 1).toLowerCase();
        const parentValue = directoryPrefix ? directoryPrefix.slice(0, -1) || '/' : '.';
        const parent = findNode(resolvePath(parentValue));
        candidates = parent?.kind === 'directory'
            ? Object.entries(parent.entries)
                .filter(([name]) => name.toLowerCase().startsWith(nameFragment))
                .sort(([left], [right]) => left.localeCompare(right))
                .map(([name, node]) => directoryPrefix + name + (node.kind === 'directory' ? '/' : ''))
            : [];
    }
    if (candidates.length === 1) {
        const match = candidates[0];
        if (!match)
            return;
        input.value = input.value.slice(0, start) + match + input.value.slice(cursor);
        const next = start + match.length;
        input.setSelectionRange(next, next);
    }
    else if (candidates.length > 1) {
        appendLine(candidates.join('  '), 'muted');
        scrollDown();
    }
}
form.addEventListener('submit', (event) => {
    event.preventDefault();
    const value = input.value;
    input.value = '';
    submit(value);
});
input.addEventListener('keydown', (event) => {
    if (event.ctrlKey && event.key.toLowerCase() === 'l') {
        event.preventDefault();
        output.replaceChildren();
    }
    else if (event.key === 'ArrowUp') {
        event.preventDefault();
        if (history.length) {
            historyIndex = Math.max(0, historyIndex - 1);
            input.value = history[historyIndex] ?? '';
            input.setSelectionRange(input.value.length, input.value.length);
        }
    }
    else if (event.key === 'ArrowDown') {
        event.preventDefault();
        historyIndex = Math.min(history.length, historyIndex + 1);
        input.value = historyIndex === history.length ? '' : (history[historyIndex] ?? '');
        input.setSelectionRange(input.value.length, input.value.length);
    }
    else if (event.key === 'Tab') {
        event.preventDefault();
        complete();
    }
    else if (event.key === 'Enter') {
        event.preventDefault();
        form.requestSubmit();
    }
});
terminal.addEventListener('pointerdown', () => input.focus());
updatePrompt();
input.focus();
