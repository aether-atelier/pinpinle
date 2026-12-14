/**
 * 程序化生成内置示例图片（可爱小柴犬与像素点缀），零外部图片请求，确保离线/初次打开立即可见精美拼豆效果
 */
export function createSampleImageCanvas(): HTMLCanvasElement {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  // 清爽浅天蓝渐层背景（配合去背开关也能干净扣图）
  ctx.fillStyle = '#E8F4FA';
  ctx.fillRect(0, 0, size, size);

  const unit = size / 16;
  const px = (x: number, y: number, w: number, h: number, color: string) => {
    ctx.fillStyle = color;
    ctx.fillRect(x * unit, y * unit, w * unit, h * unit);
  };

  // 左/右耳朵轮廓与填充
  px(2, 2, 3, 4, '#2C2C2C');
  px(11, 2, 3, 4, '#2C2C2C');
  px(3, 3, 2, 3, '#E88A3E');
  px(11, 3, 2, 3, '#E88A3E');
  px(3, 4, 1, 2, '#FAD4BF');
  px(12, 4, 1, 2, '#FAD4BF');

  // 头部深色外轮廓
  px(4, 4, 8, 1, '#2C2C2C');
  px(2, 5, 1, 6, '#2C2C2C');
  px(13, 5, 1, 6, '#2C2C2C');
  px(3, 11, 1, 1, '#2C2C2C');
  px(12, 11, 1, 1, '#2C2C2C');
  px(4, 12, 8, 1, '#2C2C2C');

  // 头部橙棕毛色
  px(3, 5, 10, 4, '#E88A3E');
  px(3, 9, 10, 2, '#E88A3E');
  px(4, 11, 8, 1, '#E88A3E');

  // 额头高光与双眉白点
  px(5, 6, 1, 1, '#FFFDF9');
  px(10, 6, 1, 1, '#FFFDF9');

  // 奶白脸颊与吻部
  px(4, 8, 8, 3, '#FFFDF9');
  px(5, 11, 6, 1, '#FFFDF9');
  px(7, 7, 2, 1, '#FFFDF9');

  // 眼睛（黑亮圆瞳 + 白色高光）
  px(4, 7, 2, 2, '#1A1A1C');
  px(10, 7, 2, 2, '#1A1A1C');
  px(4, 7, 1, 1, '#FFFFFF');
  px(10, 7, 1, 1, '#FFFFFF');

  // 腮红
  px(3, 9, 1, 1, '#F893BF');
  px(12, 9, 1, 1, '#F893BF');

  // 鼻子与微笑嘴巴
  px(7, 9, 2, 1, '#2C2C2C');
  px(6, 10, 1, 1, '#2C2C2C');
  px(9, 10, 1, 1, '#2C2C2C');
  px(7, 10, 2, 1, '#EF4D3E');

  // 红色小项圈与金色铃铛
  px(4, 12, 8, 1, '#E30328');
  px(7, 13, 2, 2, '#FFE44B');
  px(6, 13, 1, 2, '#2C2C2C');
  px(9, 13, 1, 2, '#2C2C2C');
  px(7, 15, 2, 1, '#2C2C2C');

  // 小爪子与小肉垫
  px(4, 13, 2, 2, '#E88A3E');
  px(10, 13, 2, 2, '#E88A3E');
  px(4, 14, 2, 1, '#FFFDF9');
  px(10, 14, 2, 1, '#FFFDF9');

  // 四角点缀星星/爱心元素
  px(1, 13, 1, 1, '#FFE44B');
  px(14, 2, 1, 1, '#F893BF');

  return canvas;
}
