/* Still pictures of the 3D scenes, for slow wifi and weak devices. The files are in public/img/still. They were taken from the 3D view itself, so if the 3D changes they have to be taken again. */
/** Every scene comes in three shapes, and every shape in two widths in pixels. Older phones that cannot open AVIF get the first width as WebP. 'low' is the camp on a wide window that shows only its top part. */
export const WIDTH = { phone: [720, 1080], mid: [1000, 1700], wide: [1536, 2400], low: [1200, 2000] } as const
export type Shape = keyof typeof WIDTH
/** Width divided by height of each shape. */
export const FORM: Record<Shape, number> = { phone: 9 / 16, mid: 1, wide: 2, low: 1000 / 480 }
/** Where the subject is, from left (0) to right (100), so it stays in view when the window is narrower than the picture. */
export const SPOT: Record<string, number> = { 'm1-wide': 67, 'm2-wide': 65, 'm3-wide': 67, 'm4-wide': 67, 'm5-wide': 65, 'm6-wide': 67, 'camp-wide': 24 }
/** The same from top to bottom, for very wide windows. In the middle when not listed. */
export const SPOT_Y: Record<string, number> = { 'camp-wide': 84 }
/** The first screen: the whole beach, and a sharper picture of the name on top of it. at: what each one covers in metres, from the ship: left, right, bottom, top. */
export const HERO = {
  wide: { all: { file: 'm0-wide', at: [-156.975, 123.025, -60, 95], width: [1000, 1800] }, name: { file: 'm0-wide-name', at: [-64, 30, -12, 56], width: [1000, 1900] } },
  tall: { all: { file: 'm0-tall', at: [-74.12, 49.88, -112, 114], width: [620, 930] }, name: { file: 'm0-tall-name', at: [-48, 24, -14, 58], width: [800, 1300] } },
}
/** Tiny blurred copies that come with the code, so there is something to see before the first file arrives. */
export const TINY: Record<string, string> = {
  'camp-low': 'UklGRlQAAABXRUJQVlA4IEgAAADQAwCdASoYAAwAPtFWpUwoJKOiMAgBABoJYwCdACHXT568uVD/XoAA/I+auF0HzMIMRy4p2ZSRFz/sDWZZhAK7n1zRRAwAAAA=',
  'camp-mid': 'UklGRmwAAABXRUJQVlA4IGAAAACQAwCdASoYABgAPtFcpUyoJSOiMBgIAQAaCWUAvzgQ61QQjSYAAP7DgGV8NvwObX7xFl0L0R1IAWSIbd7lioBdyJu0wJFI6nNVHp5wRYmUcLlsbawH5/7yO7SQS7kYAAA=',
  'camp-phone': 'UklGRkgAAABXRUJQVlA4IDwAAAAwAwCdASoMABUAPtFUo0uoJKMhsAgBABoJZQCdACHWrQ4wAP7DgcLUM9ozO/Xv7M7sJOiN8PF64rIAAAA=',
  'camp-wide': 'UklGRlgAAABXRUJQVlA4IEwAAABQAwCdASoYAAwAPtFYpEuoJSOhsAgBABoJYwCw7C0HxwHnAADJn//xMrLrk8uDvzXxGYokysshqJrEP7SenUOJDcqYQtF6zmbqO+QA',
  'm0-tall': 'UklGRloAAABXRUJQVlA4IE4AAADQAwCdASoMABYAPtFUpEuoJKOhsAgBABoJYwC7MoAC/jtnpBLRNpAA/pcQLfvOURQWXyBFg6oVn60bCynRFfbmHO/qT9AxEmBqa6dmAAA=',
  'm0-wide': 'UklGRmwAAABXRUJQVlA4IGAAAACQBACdASoYAA0APtFWpUwoJKOiMAgBABoJYwCdMoMeG/8BHSVUpuhhGiYpKQAA/lXTXr01BzTaDi1iH6mIb3qGTrY3d/ebyRJwhL+iYKFmEfQKCCSKqTkdx6Jf31jSAAA=',
  'm1-mid': 'UklGRqYAAABXRUJQVlA4IJoAAADQBACdASoYABgAPtFao02oJSMiKA1RABoJZQCdIUwBnSfsH0V+g7Dv1HBfTUQUgAD+kB7d8xWQ9qVZId35+Xzr0Y1Sf8TxXuiXODTgwR40Y/M+4etKC//yqPnJ9UF2y8XQjImgI/Sx4ld1rFV9NWOCU/LqqLhkAKZnDOuHKoVF2ynRONM/mmyMKW9k3byS8xwhgeJ6Mye0LAAA',
  'm1-phone': 'UklGRmwAAABXRUJQVlA4IGAAAAAQBACdASoMABUAPtFUo0uoJKMhsAgBABoJZQCdACKUlX8QxtTfysCRvAD+k6+GUYHXlSpv5sDuZmeDVUVKLB8ETq4ZE+PhkzaIsZQ3VLOXXBcW9+d0x1RmHHrdVUe3AAA=',
  'm1-wide': 'UklGRmgAAABXRUJQVlA4IFwAAADwAwCdASoYAAwAPtFYpEuoJSOhsAgBABoJQBOgA9DFbp8g6Jjk+32AAP7FgbWtxb956R6+Vd9c66BeaZ5M8OI6j35LusGMQORexSe4aN+9YlyGTZSw31VtEAAAAA==',
  'm2-mid': 'UklGRm4AAABXRUJQVlA4IGIAAAAQBACdASoYABgAPsFKn0unpCKht/qoAPAYCUAVhmyAaFVrgUCQj58+QAD+5yp8CmS/oirr7b7TWGbu2GwYjd5U4D4e2QHGx0ewzJoaM9juX/Ue3MtyUxN89w2sC17WQTgAAA==',
  'm2-phone': 'UklGRkwAAABXRUJQVlA4IEAAAABwAwCdASoMABUAPtFUo0uoJKMhsAgBABoJYwCdMoADTYiEhAAA/ucX9FubY/IoMPA5/NLEt+AvXGgbVfI7AAAA',
  'm2-wide': 'UklGRlQAAABXRUJQVlA4IEgAAABwAwCdASoYAAwAPtFUo0uoJKMhsAgBABoJQBdgBDrVoab/KPAA/tNGuEEJwrS1o7DCJJdk70XvxVGaQhUDRNrZ+5Uk14aAAAA=',
  'm3-mid': 'UklGRpQAAABXRUJQVlA4IIgAAACwBACdASoYABgAPtFSpUuoJKOhsBgMAQAaCUAAA3LcjSpQMO8iAedAq528proAAP6OF5H4WpBcjocwbdbd6kaS6pW+/vw3tBVkw0SNbz6eYQNyCi9Mu9RGcod+ypwZGfmq/4ruYjSkoolwy0jIMo78XP+kVmcYx+DhuNIxyIJ150xpA8JAcAAA',
  'm3-phone': 'UklGRmAAAABXRUJQVlA4IFQAAAAQBACdASoMABUAPtFUo0uoJKMhsAgBABoJZQCxDJPCxx8bPj0FeEAcoAD+jBCj93y1XasZznA27rrj1128h4tPRXLqVuzGSu3b0IT1a4JBwtOuAAA=',
  'm3-wide': 'UklGRngAAABXRUJQVlA4IGwAAAAwBACdASoYAAwAPtFUpEuoJKOhsAgBABoJYwCdIIjCxiM7oQZgzhiFuAAA/rHmTIG+Pyk61v0r2ihLGHXry7Jc2/jTmBuQfrXg7noidKU2F0dVGMqPYgQ7nljfBTgCqi5vzH6TyjnVzQqCAAA=',
  'm4-mid': 'UklGRqAAAABXRUJQVlA4IJQAAABwBACdASoYABgAPtFYpk0oJSOiMBgIAQAaCWMAwoAIhPrp0TxuQMH2xxzPAAD54y+x/UkgmD7swJwQK1svV1amEYRLzUq9rtNVtkqf/sBIjHwvZ7crgW6Ar2kvofxjfhBKXsYhaecGAqEa7t/EGSW7ry5viGkHkfW9fY9+RbbZxuiH0XLbQ0pKfimk3W3hRoKgAAAA',
  'm4-phone': 'UklGRmYAAABXRUJQVlA4IFoAAABQAwCdASoMABUAPtFUo0uoJKMssAgBkBoJZQCsABjIMgXsAAD+rIkbJ4mXK+iuDJc/zxmvHw3zh+iM8rXsXyUJ49e/YRkfN+5FQQDaPxRvTdkldcYIBkYSpgA=',
  'm4-wide': 'UklGRpAAAABXRUJQVlA4IIQAAAAwBACdASoYAAwAPtFWpEuoJKOhsAgBABoJQBOmUGVTBZNU8dR38btHNwAAyrPHVv7+elYsxcfM2txPKNnQaKthwzXU113IVUcrG1HDnfM7afylzuB/5FFVZfCMNsXUnPhyvn8mxFj7ovD3dmh5tOIaac5zCqwPicnvJ4Z/ASgQmQ92AAA=',
  'm5-mid': 'UklGRnIAAABXRUJQVlA4IGYAAABwBACdASoYABgAPtFco02oJSMiKA1RABoJZQCw7BESsI5Zk2WM74egaSKjAAD+DxxIB7i+uajE+v2lqb+gr840flgfcrlPv9NFMdxTygcGLu2zRwjAUvEXrRREJ2umXcSadOBgAAA=',
  'm5-phone': 'UklGRlQAAABXRUJQVlA4IEgAAACQAwCdASoMABUAPtFYpkwoJSOiMAgBABoJZQAAW6XZeAQn7dAAAP4PKdwBGAey0zTKZvUB3M+jMJMTcFKKX10WWiVHr+CAAAA=',
  'm5-wide': 'UklGRloAAABXRUJQVlA4IE4AAADwAwCdASoYAAwAPtFUo0uoJKMhsAgBABoJYwCdACPyZrDDX0+Q8A0gAP4ay6B4KJS9B49lIwT93B/HmbxfB3TWRPx6i30CiJofsgqJIAA=',
  'm6-mid': 'UklGRnQAAABXRUJQVlA4IGgAAADwAwCdASoYABgAPtFYo0uoJSMhsAgBABoJYwC3uBZO5DLntSmDfDQAAPnWjNYNC9xZE5VggCebY9Kbq+VqsfQKP3tnxLjjwESAEqM9sGPsMMYDuChtvNFOu6Nzs2hvLgaCbO/AAUCAAA==',
  'm6-phone': 'UklGRlQAAABXRUJQVlA4IEgAAAAwAwCdASoMABUAPtFUo0uoJKMhsAgBABoJYwC7ABZHXP8AAPnWjQTdjhe5fLDFjbhQyCCjneazdtlSi1njXvmB5inACmI9IAA=',
  'm6-wide': 'UklGRnQAAABXRUJQVlA4IGgAAACwAwCdASoYAAwAPtFWo0uoJKMhsAgBABoJZACdMoACnwOLdCwwUAD9HGZQX3oNyP4fgm/boE3f0CUzdgK8wGO/JS864wG4atBPPDU+lrVWd+yAP193LfcIf4SyzQV91DtAuYza+AAAAA==',
  'plan-mid': 'UklGRnwAAABXRUJQVlA4IHAAAAAwBACdASoYABgAPtFWpU0oJKOiMBgIAQAaCWUAsOwPYktrRuOqMMbIKAAA+myZtE8VF/RvxM6j6Ajswm0CVd4xdkrtc8wuQY17h5hr8CrZQX389XkJrdEixIHwOaH3+TzfMpty8AqJmmOh86UgAAAA',
  'plan-phone': 'UklGRlYAAABXRUJQVlA4IEoAAABQAwCdASoMABUAPtFUo0uoJKMhsAgBABoJZQCsACBu08bMAADynKcPPU4PaRJdgJAKXK1ftWSQeS4xSMIoOMje3oxs+6dd7DgAAA==',
  'plan-wide': 'UklGRmgAAABXRUJQVlA4IFwAAADwAwCdASoYAAwAPtFYpEwoJSOiMAgBABoJZQCdAB6XThM79e0ncbNQAPzJJwtP4NNNWd6pngy8aBjHu9Lyg4eeirmTFUVAbncputM9A1RoM2RXKnuqja0/WCKAAA==',
}
