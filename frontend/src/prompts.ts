export interface PromptExample {
  id: string;
  category: "procedural" | "compose";
  text: string;
}

export const EXAMPLE_PROMPTS: PromptExample[] = [
  {
    id: "p1",
    category: "procedural",
    text: "一个红色方块在 3 秒内从屏幕左侧匀速滑到右侧",
  },
  {
    id: "p2",
    category: "procedural",
    text: '标题 "Hello, World" 在 4 秒内从左到右逐字符打字效果出现',
  },
  {
    id: "p3",
    category: "procedural",
    text: "一个圆形从中心放大到全屏，颜色从蓝色渐变到紫色，2 秒",
  },
  {
    id: "c1",
    category: "compose",
    text: "前 2 秒只显示 intro.mp4，第 2 秒开始 logo.png 从右下角淡入并停留 3 秒，全程播放 music.wav，共 5 秒",
  },
  {
    id: "c2",
    category: "compose",
    text: "把 photo1.jpg、photo2.jpg、photo3.jpg 串成 6 秒幻灯片，每张 2 秒，配 bgm.mp3",
  },
];
