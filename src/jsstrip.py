"""(v627) The website build's script with its comments and extra spacing taken out (pure Python, so the GitHub Pages build
needs nothing installed). Names, syntax and every string, template and regex stay byte for byte; a comment becomes a
space (or a line break when it held one, so automatic semicolons are kept), runs of spaces and tabs become one space, and
blank lines and indentation go. The source in src/js keeps all its comments; only the published page is smaller.
strip(js) -> str. Raises ValueError on anything it cannot read safely (the build then keeps the unstripped script)."""

_REGEX_AFTER_KW = {'return', 'typeof', 'instanceof', 'in', 'new', 'delete', 'void', 'throw', 'case', 'do', 'else',
                   'yield', 'extends'}   # ('of' and 'await' can be plain names here)
_IDCH = set('abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789_$')


def strip(src):
    out = []            # output pieces
    n = len(src)
    i = 0
    tstack = []         # template nesting: brace depth at each open ${
    depth = 0           # current brace depth
    last = ''           # last significant output token kind: 'id', 'num', 'str', 'punc:<c>', 'kw:<w>', 'regex', ''
    pend_ws = ''        # pending whitespace: '', ' ' or '\n'

    def emit(s, kind):
        nonlocal pend_ws, last
        if pend_ws:
            if out:
                prev = out[-1][-1]
                # a space only where two tokens would otherwise join (ids, numbers, + +, - -, / /)
                if pend_ws == '\n':
                    out.append('\n')
                elif (prev in _IDCH or ord(prev) > 127) and (s[0] in _IDCH or ord(s[0]) > 127):
                    out.append(' ')
                elif prev in '+-/' and s[0] in '+-/':
                    out.append(' ')
                elif prev == '.' and s[0].isdigit():
                    out.append(' ')
            pend_ws = ''
        out.append(s)
        last = kind

    def regex_allowed():
        if last in ('id', 'num', 'str', 'regex'):
            return False
        if last.startswith('kw:'):
            return True
        if last.startswith('punc:'):
            return last[5:] not in (')', ']', '}')
        return True

    while i < n:
        c = src[i]
        # whitespace
        if c in ' \t\r\n\f\v\u00a0\ufeff\u2028\u2029':
            j = i
            nl = False
            while j < n and src[j] in ' \t\r\n\f\v\u00a0\ufeff\u2028\u2029':
                if src[j] in '\n\r\u2028\u2029':
                    nl = True
                j += 1
            if nl:
                pend_ws = '\n'
            elif pend_ws != '\n':
                pend_ws = ' '
            i = j
            continue
        # comments
        if c == '/' and i + 1 < n and src[i + 1] == '/':
            j = src.find('\n', i)
            if j < 0:
                j = n
            i = j
            continue
        if c == '/' and i + 1 < n and src[i + 1] == '*':
            j = src.find('*/', i + 2)
            if j < 0:
                raise ValueError('unclosed comment at %d' % i)
            body = src[i:j + 2]
            if '\n' in body or '\r' in body:
                pend_ws = '\n'
            elif pend_ws != '\n':
                pend_ws = ' '
            i = j + 2
            continue
        # strings
        if c == '"' or c == "'":
            j = i + 1
            while True:
                if j >= n:
                    raise ValueError('unclosed string at %d' % i)
                d = src[j]
                if d == '\\':
                    j += 2
                    continue
                if d == c:
                    break
                if d == '\n':
                    raise ValueError('newline in string at %d' % i)
                j += 1
            emit(src[i:j + 1], 'str')
            i = j + 1
            continue
        # template literal (or its continuation after a ${...})
        if c == '`' or (c == '}' and tstack and tstack[-1] == depth):
            if c == '}':
                tstack.pop()
            j = i + 1
            while True:
                if j >= n:
                    raise ValueError('unclosed template at %d' % i)
                d = src[j]
                if d == '\\':
                    j += 2
                    continue
                if d == '`':
                    emit(src[i:j + 1], 'str')
                    i = j + 1
                    break
                if d == '$' and j + 1 < n and src[j + 1] == '{':
                    emit(src[i:j + 2], 'punc:{')
                    tstack.append(depth)
                    i = j + 2
                    break
                j += 1
            continue
        # regex literal
        if c == '/' and regex_allowed():
            j = i + 1
            cls = False
            while True:
                if j >= n:
                    raise ValueError('unclosed regex at %d' % i)
                d = src[j]
                if d == '\\':
                    j += 2
                    continue
                if d == '\n':
                    raise ValueError('newline in regex at %d' % i)
                if cls:
                    if d == ']':
                        cls = False
                elif d == '[':
                    cls = True
                elif d == '/':
                    break
                j += 1
            j += 1
            while j < n and (src[j] in _IDCH):
                j += 1
            emit(src[i:j], 'regex')
            i = j
            continue
        # identifiers / keywords / numbers
        if c in _IDCH or ord(c) > 127 or (c == '#' and i + 1 < n and src[i + 1] in _IDCH):
            j = i + 1
            if c.isdigit():
                while j < n and (src[j] in _IDCH or src[j] == '.' or (src[j] in '+-' and src[j - 1] in 'eE' and not src[i:j].lower().startswith('0x'))):
                    j += 1
                emit(src[i:j], 'num')
            else:
                while j < n and (src[j] in _IDCH or ord(src[j]) > 127):
                    j += 1
                w = src[i:j]
                emit(w, 'kw:' + w if w in _REGEX_AFTER_KW else 'id')
            i = j
            continue
        if c == '.' and i + 1 < n and src[i + 1].isdigit():
            j = i + 1
            while j < n and (src[j] in _IDCH or (src[j] in '+-' and src[j - 1] in 'eE')):
                j += 1
            emit(src[i:j], 'num')
            i = j
            continue
        # punctuation
        if c == '{':
            depth += 1
        elif c == '}':
            depth -= 1
        emit(c, 'punc:' + c)
        i += 1
    if tstack:
        raise ValueError('unclosed template expression')
    return ''.join(out)
