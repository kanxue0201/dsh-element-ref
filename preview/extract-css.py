import re, os
src = r'D:\dsh_asar\dsh\node_modules\@deepseek-ai\dsh-client-ui-sidebar-browser\lib\client.js'
text = open(src, encoding='utf-8').read()
m = re.search(r'const css = "((?:[^"\\]|\\.)*)";', text)
assert m, 'css literal not found'
css = m.group(1).replace('\\"', '"').replace('\\n', '\n')
css = css.replace('.bZwPEG_', '.sb_')
os.makedirs('preview', exist_ok=True)
open('preview/toolbar.css', 'w', encoding='utf-8', newline='\n').write(css.replace('}', '}\n'))
print('rules:', css.count('{'))
print('chars:', len(css))
