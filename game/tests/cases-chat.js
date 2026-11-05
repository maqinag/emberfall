/* 聊天的本地逻辑：频率、气泡、聊天框、图片解码。真实收发在 coop.mjs */
window.__chatCases = function (k) {
  var g = k.g, W = k.W, check = k.check, tick = k.tick, arena = k.arena;
  var C = W.Chat, I = W.ChatInput, N = W.Net, ctx = document.querySelector("canvas").getContext("2d");
  var sent = [], send = N.send, status = N.status, lan = N.lan, joined = W.Hall.joined, ws = N.ws;

  function online() {
    var p = arena("vanguard", "camp", [22, 12]);
    g.flags = { act1_done: true, fire_camp: true }; g.foes = [];
    N.lan = true; N.status = "on"; W.Hall.joined = true; N.ws = { readyState: 1, close: function () {} };
    C.log = []; C.bubbles = {}; C.textAt = 0; C.imgAt = 0;
    return p;
  }
  N.send = function (m) { sent.push(m); };

  /* 能不能聊 */
  online(); N.status = "off";
  check("没联网不能聊", !C.ready(g));
  check("没联网打不开输入栏", I.open(g) === false && !g.chatOpen);
  online(); g.flags = {};
  check("大厅外不能聊", !C.ready(g));
  online();
  check("大厅能聊", C.ready(g));
  g.run = { def: W.TUNE.RUNS.arena }; g.coop = true;
  check("对局能聊", C.ready(g));
  g.run = null; g.coop = false;

  /* 发送 */
  online(); sent.length = 0;
  check("发文字", C.say(g, "  你好  ") && sent[0].text === "你好");
  check("自己也看到", C.log[0].text === "你好" && C.log[0].key === "me");
  check("自己有气泡", !!C.bubbles.me);
  check("一秒内不能再发", C.say(g, "再来") === false && sent.length === 1 && g.toast === "发太快了", g.toast);
  C.textAt = 0;
  check("空消息不发", C.say(g, "    ") === false && sent.length === 1);
  check("表情", C.emote(g, 3) && sent[1].emo === 3);
  C.textAt = 0;
  var long = new Array(300).join("字");
  C.say(g, long);
  check("文字截到上限", sent[2].text.length === C.MAX_TEXT, sent[2].text.length);
  C.textAt = 0; C.say(g, new Array(200).join("😀"));
  check("截断不切坏 emoji", Array.from(sent[3].text).length === C.MAX_TEXT && sent[3].text.indexOf("�") < 0);
  check("表情都存在", C.EMOTES.length === 16);

  /* 折行 */
  check("短文字一行", C.wrap("你好").length === 1);
  check("按字符折行", C.wrap(new Array(20).join("字")).length === 2);
  var w = C.wrap(new Array(100).join("字"));
  check("最多三行并省略", w.length === 3 && w[2].slice(-1) === "…", w.length);
  check("折行不切坏 emoji", C.wrap(new Array(20).join("😀")).join("").indexOf("�") < 0);

  /* 绘制 */
  online(); C.textAt = 0; C.say(g, "第一行第一行第一行第一行第一行第一行");
  C.drawBubbles(ctx, g); C.drawBox(ctx, g);
  C.textAt = 0; C.emote(g, 0); C.drawBubbles(ctx, g); C.drawBox(ctx, g);
  check("气泡会替换", C.bubbles.me.emo === 0);
  C.bubbles.me.at = Date.now() - 7000; C.drawBubbles(ctx, g);
  check("气泡到时消失", !C.bubbles.me);
  C.receive(g, { id: 55, name: "路人", text: "嗨" });
  C.drawBubbles(ctx, g);
  check("找不到人时不崩但还在聊天框", C.log[C.log.length - 1].name === "路人");
  check("聊天框显示", C.visible(g));
  C.lastAt = Date.now() - 13000;
  check("聊天框淡出", !C.visible(g));
  g.chatOpen = true;
  check("输入时常亮", C.visible(g));
  g.chatOpen = false;
  for (var i = 0; i < 50; i++) C.receive(g, { id: 1, name: "a", text: "x" + i });
  check("只留最近 30 条", C.log.length === 30 && C.log[29].text === "x49");
  C.drawBox(ctx, g);

  /* 图片 */
  online();
  var bad = C.add(g, { name: "x", img: "data:image/svg+xml;base64,PHN2Zz4=" }, 9);
  check("客户端也拒绝 SVG", !bad.img && bad.text.length > 0 && !bad.loading);
  bad = C.add(g, { name: "x", img: "javascript:alert(1)" }, 9);
  check("拒绝非图片地址", !bad.img && !bad.loading);
  check("图片校验规则", C.IMG_OK.test("data:image/png;base64,AAAA") && C.IMG_OK.test("data:image/jpeg;base64,AA==") && !C.IMG_OK.test("data:image/gif;base64,AA") && !C.IMG_OK.test("data:text/html;base64,AA"));
  C.imgAt = 0; sent.length = 0;
  check("发图片", C.image(g, "data:image/png;base64,AAAA") && sent[0].img);
  check("图片五秒一张", C.image(g, "data:image/png;base64,AAAA") === false);

  /* 输入栏 */
  online(); g.input = { right: true };
  check("打开输入栏", I.open(g) === true && g.chatOpen);
  check("打开时清空按键", !g.input.right);
  var el = document.activeElement;
  check("焦点在输入框", el && el.tagName === "INPUT", el && el.tagName);
  var x0 = g.player.x;
  window.dispatchEvent(new KeyboardEvent("keydown", { key: "d", bubbles: true }));
  el.dispatchEvent(new KeyboardEvent("keydown", { key: "d", bubbles: true }));
  tick(10);
  check("打字时角色不动", g.player.x === x0 && !g.input.right, g.player.x - x0);
  el.blur();
  window.dispatchEvent(new KeyboardEvent("keydown", { key: "d", bubbles: true }));
  tick(5);
  check("焦点被点走按键也不漏", g.player.x === x0 && document.activeElement === el, g.player.x - x0);
  sent.length = 0; C.textAt = 0; el.value = "测试";
  el.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", isComposing: true, bubbles: true }));
  check("输入法选词不发送", sent.length === 0 && g.chatOpen);
  el.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
  check("Enter 发送并关闭", sent[0] && sent[0].text === "测试" && !g.chatOpen);
  I.open(g); el = document.activeElement; el.value = "不发";
  sent.length = 0;
  el.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
  check("Esc 关闭不发", !sent.length && !g.chatOpen);
  check("没有写 innerHTML", String(I.build).indexOf("innerHTML") < 0 && String(C.add).indexOf("innerHTML") < 0);
  check("键位有默认值", W.Settings.data.keys.chat === "y");

  N.send = send; N.status = status; N.lan = lan; W.Hall.joined = joined; N.ws = ws;
  C.log = []; C.bubbles = {}; g.mode = "play"; g.input = {}; g.flags = {}; g.chatOpen = false;
};
