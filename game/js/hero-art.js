/* 海报拆件：每位角色只解码一张图集，按现有骨骼原点缓存透明部件与远侧阴影。 */
(function () {
  "use strict";
  var G = window.G;

  function canvas(w, h) {
    var c = document.createElement("canvas");
    c.width = w; c.height = h;
    return c;
  }

  function part(sheet, pixels, index, cols, rows, geometry) {
    var col = index % cols, row = Math.floor(index / cols), region = geometry[5] || [0, 0, 1, 1];
    var left = Math.round(col * sheet.width / cols), top = Math.round(row * sheet.height / rows);
    var cellW = Math.round((col + 1) * sheet.width / cols) - left;
    var cellH = Math.round((row + 1) * sheet.height / rows) - top;
    var x0 = left + Math.round(region[0] * cellW), y0 = top + Math.round(region[1] * cellH);
    var cw = Math.round(region[2] * cellW), ch = Math.round(region[3] * cellH);
    var minX = cw, minY = ch, maxX = -1, maxY = -1;
    // 在源图上只扫描一次。低透明度孤点不计入主体边界，避免压小实际部件。
    for (var y = 0; y < ch; y++) {
      for (var x = 0; x < cw; x++) {
        if (!(pixels[((y0 + y) * sheet.width + x0 + x) * 4 + 3] >= 32)) continue;
        minX = Math.min(minX, x); minY = Math.min(minY, y);
        maxX = Math.max(maxX, x); maxY = Math.max(maxY, y);
      }
    }
    if (maxX < minX || maxY < minY) throw new Error("图集部件为空: " + index);
    minX = Math.max(0, minX - 1); minY = Math.max(0, minY - 1);
    maxX = Math.min(cw - 1, maxX + 1); maxY = Math.min(ch - 1, maxY + 1);
    var w = maxX - minX + 1, h = maxY - minY + 1, c = canvas(w, h);
    c.getContext("2d").drawImage(sheet, x0 + minX, y0 + minY, w, h, 0, 0, w, h);
    var dark = canvas(w, h), dc = dark.getContext("2d");
    dc.drawImage(c, 0, 0);
    dc.globalCompositeOperation = "source-atop";
    dc.fillStyle = "rgba(43,29,52,0.20)";
    dc.fillRect(0, 0, w, h);
    return { canvas: c, dark: dark, x: geometry[1], y: geometry[2], w: geometry[3], h: geometry[4] };
  }

  G.HeroArt = {
    load: function (id, ready, failed, src) {
      var data = G.HERO_ART, hero = data && data.heroes[id.replace(/^hero_/, "")];
      if (!hero) return false;
      var img = new Image();
      img.onload = function () {
        try {
          var sheet = canvas(img.naturalWidth, img.naturalHeight), sc = sheet.getContext("2d");
          sc.drawImage(img, 0, 0);
          var pixels = sc.getImageData(0, 0, sheet.width, sheet.height).data, parts = {};
          Object.keys(hero.parts).forEach(function (name) {
            var g = hero.parts[name];
            parts[name] = part(sheet, pixels, g[0], hero.columns || data.columns, hero.rows || data.rows, g);
          });
          // 原入口与头像均复用这个对象；全部成功后一次性启用，避免缺头或缺手。
          ready({ quality: data.version, frame: [-40, -50, 80, 90], parts: parts, top: parts.head ? parts.head.y : 0, box: { x: 0, y: 0, w: 800, h: 900 } });
        } catch (err) { failed(err); }
      };
      img.onerror = function () { failed(new Error("无法解码角色图集: " + id)); };
      img.src = src || hero.src;
      return true;
    }
  };
})();
