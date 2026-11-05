/* 对白数据：剧本见 docs/emberfall-script.md */
(function () {
  "use strict";

  var G = (window.G = window.G || {});
  G.World = G.World || {};

  G.World.NAMES = { atai: "守灯人阿苔", wenqiu: "书记闻秋", peddler: "灰商", refugee: "逃上崖的人", vanguard: "凯恩", ranger: "莉亚", mage: "薇拉", stele: "碑文", oath: "断誓者", ashlord: "灰烬领主" };

  G.World.OPENING = ["灰往上飘的那年，", "崖上最后一盏灯，", "开始忘记自己为什么亮着。"];

  G.World.ARRIVAL = ["灯芯灭了。", "城里的火，一盏接一盏暗下去。", "冷的人开始往崖上走——", "那里还亮着最后一盏灯。"];

  G.World.ABILITIES = {
    djump: { name: "余烬跃", desc: "在空中再按一次空格，可以再跳一次。", stele: "灰比人轻，所以它总能上去。" },
    wall: { name: "壁跳", desc: "空中贴墙会下滑，这时按跳跃蹬墙。" },
    hook: { name: "藤钩", desc: "空中靠近钩点时按交互键荡过去，再按一次松手。" },
    sink: { name: "潜根", desc: "闪避可以穿过根墙。" }
  };

  // 每条是 [说话人, 台词]；"hero" 由当前主角替换，hero 字段是三位主角各自的台词
  G.World.TALK = {
    stele_gate: {
      lines: [["stele", "来的人，请留下名字。"]],
      after: { flag: "belfry_seen", lines: [["stele", "（碑面空白。刻过字的地方，只剩一层灰。）"]] }
    },
    atai_arrive: {
      lines: [
        ["atai", "你也上来了。看见了吗？这些人没地方去了。"],
        ["atai", "灯芯一死，城就冷了。他们只能挤到末灯底下，靠它烧剩的那点热。"],
        ["hero", { vanguard: "这是我们杀出来的结果。", ranger: "我要找的人，也许在他们中间。", mage: "火没有灭，只是换了地方。" }],
        ["atai", "灯座底下烧穿了一道裂隙，里面的灰还记得你杀过的东西。"],
        ["atai", "想练手就进去。想回崖下，就到火边坐坐，你走过的火这儿都接得上。"]
      ]
    },
    stele_moss: { lines: [["stele", "（树根爬满石碑。字没有被抹掉，是被根一笔一笔描过。）"], ["stele", "往下走的人，把名字留给根。"]] },
    rootkeeper: {
      lines: [["refugee", "我下来找我男人的名字。根里听得见。"], ["refugee", "三条根脉各有一个东西守着。它们不倒，这火脚下的根不会松。"]],
      repeat: [["refugee", "沼里的雾，火能烧开。别在里头待太久。"]]
    },
    atai_camp: {
      lines: [["atai", "板上是他们留的话。帮不帮，你自己看。"], ["atai", "要继续往下，崖边左头有根绳子，通到苔庭。"]],
      repeat: [["atai", "绳子在崖边左头。下面是苔庭。"]]
    },
    refugee_a: { lines: [["refugee", "下面的灶冷了。我抱着锅走了一整夜。"]], repeat: [["refugee", "……火还亮着吗？亮着就好。"]] },
    refugee_b: { lines: [["refugee", "有人说那道缝里能听见死人说话。我听见我男人了。我不敢过去。"]], repeat: [["refugee", "别站那么近。"]] },
    refugee_c: {
      lines: [["refugee", "那块石头怪得很。有时候里面映着别处的火，就是另一个人的。"]],
      repeat: [["refugee", "碰一碰它，也许有人和你一道走。"]]
    },
    wenqiu_camp: { lines: [["wenqiu", "名册烧到这儿，就不再少了。"], ["wenqiu", "上来的人，我一个一个记。"]], repeat: [["wenqiu", "今天又多了四个名字。"]] },
    q_lamp_offer: { lines: [["atai", "灯油快见底了。那些东西身上有油，你去崖上杀十来只，我自有办法。"]] },
    q_lamp_done: { lines: [["atai", "够烧一阵子。这些龙魂你拿着，别问是谁的。"]] },
    q_names_offer: { lines: [["wenqiu", "我背后这面墙是后砌的。墙那边是书库，有块碑我一直没敢读。"], ["wenqiu", "你力气大。替我读读。"]] },
    q_names_done: { lines: [["wenqiu", "“从这一页开始”……那是我的笔迹。"], ["wenqiu", "这页给你。我不想再记得它了。"]] },
    q_debt_offer: { lines: [["peddler", "崖上有三笔坏账，个头都不小。替我收了，有赏。"]] },
    q_debt_done: { lines: [["peddler", "账平了。死人不收账，但我收。"]] },
    stele_archive: {
      lines: [["stele", "这里烧过一次名册。烧的人记下了烧掉的名字。"], ["stele", "最后一行字迹很新：“灯油不够了，从这一页开始。”"]]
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
