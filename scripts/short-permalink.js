const frontMatter = require('hexo-front-matter');

hexo.extend.filter.register('post_permalink', (post) => {
  const fm = post.raw ? frontMatter.parse(post.raw) : {};
  const code = fm && fm.slug ? String(fm.slug) : '';
  if (/^[A-Za-z0-9]{4,12}$/.test(code)) post.slug = code;
});

hexo.extend.filter.register('after_post_render', (post) => {
  const fm = post.raw ? frontMatter.parse(post.raw) : {};
  const code = fm && fm.slug ? String(fm.slug) : '';
  if (/^[A-Za-z0-9]{4,12}$/.test(code)) post.slug = code;
  return post;
});
