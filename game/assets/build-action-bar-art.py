from pathlib import Path
import base64,json
root=Path('game/assets/ui')
files=[root/'action_bar.png']+sorted(root.glob('skill_*.png'))
data={p.stem:'data:image/png;base64,'+base64.b64encode(p.read_bytes()).decode('ascii') for p in files}
Path('game/js/action-bar-art-bundle.js').write_text('/* 从 assets/ui 的操作栏和技能图标生成。 */\n(function(){window.G.ACTION_BAR_ART='+json.dumps(data,separators=(',',':'))+';})();\n',encoding='utf-8')
