/* ============================================================
   Aurora X1 Pro · Repair Manual Charts & Data
   ============================================================ */
(function () {
  'use strict';

  /* ---------- BOM 数据 ---------- */
  var BOM = [
    { id: 'P01', name: '屏幕总成', qty: 1, level: '★★★' },
    { id: 'P02', name: '中框', qty: 1, level: '★★☆' },
    { id: 'P03', name: '后盖玻璃', qty: 1, level: '★★☆' },
    { id: 'P04', name: '主板', qty: 1, level: '★★★' },
    { id: 'P05', name: '电池', qty: 1, level: '★★☆' },
    { id: 'P06', name: '主摄模组', qty: 1, level: '★★☆' },
    { id: 'P07', name: '超广角镜头', qty: 1, level: '★☆☆' },
    { id: 'P08', name: '长焦镜头', qty: 1, level: '★☆☆' },
    { id: 'P09', name: '前置摄像头', qty: 1, level: '★☆☆' },
    { id: 'P10', name: '听筒', qty: 1, level: '★☆☆' },
    { id: 'P11', name: '底部扬声器', qty: 1, level: '★☆☆' },
    { id: 'P12', name: '振动马达', qty: 1, level: '★★☆' },
    { id: 'P13', name: 'SIM 卡托', qty: 1, level: '★☆☆' },
    { id: 'P14', name: 'Type-C 接口', qty: 1, level: '★★★' },
    { id: 'P15', name: '音量键', qty: 2, level: '★☆☆' },
    { id: 'P16', name: '电源键', qty: 1, level: '★☆☆' },
    { id: 'P17', name: '无线充电线圈', qty: 1, level: '★★☆' },
    { id: 'P18', name: '均热板 VC', qty: 1, level: '★☆☆' }
  ];
  var LEVEL_COLOR = { '★★★': 'var(--danger)', '★★☆': 'var(--warn)', '★☆☆': 'var(--ok)' };

  function fillBom() {
    var left = document.getElementById('bomBody1');
    var right = document.getElementById('bomBody2');
    if (!left || !right) return;
    BOM.forEach(function (p, i) {
      var tr = '<tr><td class="mono" style="color:var(--accent2)">' + p.id + '</td><td>' + p.name +
        '</td><td class="mono">×' + p.qty + '</td><td><span class="badge" style="color:' +
        LEVEL_COLOR[p.level] + ';border-color:' + LEVEL_COLOR[p.level] + '">' + p.level + '</span></td></tr>';
      (i < 9 ? left : right).insertAdjacentHTML('beforeend', tr);
    });
  }
  fillBom();

  /* ---------- ECharts ---------- */
  var style = getComputedStyle(document.documentElement);
  var accent = style.getPropertyValue('--accent').trim();
  var accent2 = style.getPropertyValue('--accent2').trim();
  var ink = style.getPropertyValue('--ink').trim();
  var muted = style.getPropertyValue('--muted').trim();
  var rule = style.getPropertyValue('--rule').trim();
  var bg2 = style.getPropertyValue('--bg2').trim();
  var danger = style.getPropertyValue('--danger').trim();
  var warn = style.getPropertyValue('--warn').trim();
  var ok = style.getPropertyValue('--ok').trim();

  /* 零件类别构成(环形) */
  var elBom = document.getElementById('chartBom');
  if (elBom && window.echarts) {
    var chartBom = echarts.init(elBom, null, { renderer: 'svg' });
    chartBom.setOption({
      animation: false,
      color: [accent, accent2, '#a78bfa', warn, ok, '#f472b6'],
      tooltip: { trigger: 'item', appendToBody: true,
        formatter: function (p) { return p.name + '<br/>' + p.value + ' 类零件 · ' + p.percent + '%'; } },
      legend: { bottom: 0, textStyle: { color: muted }, itemWidth: 14, itemHeight: 10 },
      series: [{
        type: 'pie', radius: ['42%', '68%'], center: ['50%', '44%'],
        avoidLabelOverlap: true, padAngle: 2, itemStyle: { borderRadius: 6 },
        label: { color: ink, fontSize: 12 },
        labelLine: { lineStyle: { color: rule } },
        data: [
          { name: '结构件', value: 5 },
          { name: '显示模块', value: 1 },
          { name: '电子模组', value: 4 },
          { name: '摄像系统', value: 4 },
          { name: '声学', value: 2 },
          { name: '电池与动力', value: 2 }
        ]
      }]
    });
    window.addEventListener('resize', function () { chartBom.resize(); });
  }

  /* 维修原因分布(柱状) */
  var elFail = document.getElementById('chartFail');
  if (elFail && window.echarts) {
    var chartFail = echarts.init(elFail, null, { renderer: 'svg' });
    chartFail.setOption({
      animation: false,
      color: [accent],
      tooltip: { trigger: 'axis', appendToBody: true,
        axisPointer: { type: 'shadow', shadowStyle: { color: 'rgba(79,143,255,0.08)' } },
        formatter: function (ps) { return ps[0].name + '<br/>占比 <b>' + ps[0].value + '%</b>'; } },
      grid: { left: 40, right: 24, top: 30, bottom: 46 },
      xAxis: {
        type: 'category', data: ['屏幕损坏', '电池老化', '接口故障', '摄像头', '扬声器', '指纹失灵', '无线充', '其他'],
        axisLine: { lineStyle: { color: rule } }, axisLabel: { color: muted, fontSize: 11, interval: 0, rotate: 20 },
        axisTick: { show: false }
      },
      yAxis: {
        type: 'value', name: '%', nameTextStyle: { color: muted },
        axisLine: { show: false }, axisLabel: { color: muted, fontSize: 11 },
        splitLine: { lineStyle: { color: rule, type: 'dashed' } }
      },
      series: [{
        type: 'bar', data: [26, 22, 12, 10, 8, 7, 5, 10],
        barWidth: '48%',
        itemStyle: {
          borderRadius: [5, 5, 0, 0],
          color: function (p) {
            var arr = [accent, accent2, '#a78bfa', warn, ok, '#f472b6', '#c9a24a', muted];
            return arr[p.dataIndex] || accent;
          }
        },
        label: { show: true, position: 'top', color: muted, fontSize: 11, formatter: '{c}%' }
      }]
    });
    window.addEventListener('resize', function () { chartFail.resize(); });
  }

  /* ---------- Mermaid ---------- */
  if (window.mermaid) {
    mermaid.initialize({
      startOnLoad: true,
      theme: 'dark',
      themeVariables: {
        darkMode: true,
        background: 'transparent',
        primaryColor: 'rgba(79,143,255,0.12)',
        primaryBorderColor: accent,
        primaryTextColor: ink,
        secondaryColor: 'rgba(0,212,192,0.10)',
        secondaryBorderColor: accent2,
        secondaryTextColor: ink,
        tertiaryColor: 'rgba(17,24,40,0.8)',
        tertiaryBorderColor: rule,
        lineColor: muted,
        textColor: ink,
        fontFamily: 'WorkSans, "Microsoft YaHei", sans-serif',
        clusterBkg: 'rgba(17,24,40,0.7)',
        clusterBorder: rule
      },
      flowchart: { curve: 'basis', nodeSpacing: 40, rankSpacing: 46 }
    });
  }
})();
