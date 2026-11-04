/* 对白数据：剧本见 docs/emberfall-script.md */
(function () {
  "use strict";

  var G = (window.G = window.G || {});
  G.World = G.World || {};

  G.World.NAMES = { atai: "守灯人阿苔", wenqiu: "书记闻秋", vanguard: "凯恩", ranger: "莉亚", mage: "薇拉", stele: "碑文", oath: "断誓者", ashlord: "灰烬领主" };

  G.World.OPENING = ["灰往上飘的那年，", "崖上最后一盏灯，", "开始忘记自己为什么亮着。"];

  G.World.ABILITIES = {
    djump: { name: "余烬跃", desc: "在空中再按一次空格，可以再跳一次。", stele: "灰比人轻，所以它总能上去。" }
  };

  // 每条是 [说话人, 台词]；"hero" 由当前主角替换，hero 字段是三位主角各自的台词
  G.World.TALK = {
    stele_gate: {
      lines: [["stele", "来的人，请留下名字。"]],
      after: { flag: "belfry_seen", lines: [["stele", "（碑面空白。刻过字的地方，只剩一层灰。）"]] }
    },
    stele_ante: { lines: [["stele", "王在此立誓：火不灭，城不亡。"], ["stele", "下面有一行更小的字，被人用指甲刻上去：灯芯不算人。"]] },
    atai_first: {
      lines: [
        ["atai", "你也是来烧的？……别怕，我说的是柴。"],
        ["hero", { vanguard: "王庭的灯，什么时候轮到一个老太婆看了？", ranger: "我在找一个人。我……说不出她的名字。", mage: "你添的是什么柴，阿苔？你我都清楚。" }],
        ["atai", "坐吧。火还没灭，路还在往下。"],
        ["atai", "记住，在这儿歇脚，要付账的。只是账不算在你头上。"]
      ],
      repeat: [["atai", "路分两头。往下是地牢，往上的路，你现在跳不上去。"]]
    },
    atai_belfry: {
      lines: [["atai", "往上走的人都不回头。"], ["atai", "你回头看看，城门那块碑上，还有字吗？"]],
      repeat: [["atai", "柴又矮了一截。别问我烧的是谁。"]]
    },
    wenqiu: {
      lines: [
        ["wenqiu", "别念出声。念出声的名字，火听得见。"],
        ["wenqiu", "昨天这本册子是三百页，今天两百九十九页。我没撕过。"],
        ["wenqiu", "国王没有死。他只是把死，分给了别人。"]
      ],
      repeat: [["wenqiu", "两百九十八页。"]]
    },
    oath_pre: { lines: [["oath", "我发过誓……发给谁的？你告诉我，我发给谁了？"]] },
    oath_dead: { lines: [["oath", "啊……我想起来了。是她的名字……被烧掉了。"]] },
    ashlord_pre: {
      lines: [["ashlord", { vanguard: "你来了，孩子。盾还举得起来吗？", ranger: "崖顶的孩子。你们村的名字，我吃下去的时候，是甜的。", mage: "换了名字的小贼。你想灭火？灭了火，死人就真死了。" }]]
    },
    ashlord_rage: { lines: [["ashlord", "我是灯芯！灯芯烧到底，才算尽忠！"]] },
    ashlord_dead: { lines: [["ashlord", "火……还要往下烧。去问问树……它记得所有名字。"]] },
    atai_end: {
      lines: [["atai", "你杀了一根灯芯，火暗了五分之一。今晚，城里会有人冻死。"], ["atai", "还要继续吗？"]]
    }
  };
})();
