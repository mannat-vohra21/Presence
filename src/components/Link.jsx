import { PAGE_KEYS, resolvePageKey, useRouter } from '../context/RouterContext';

/* <a> that switches pages without reloading.
   Keeps the original href; `to` forces the target page when the href
   alone is only an in-page anchor (e.g. "#calculator"). */
export default function Link({ href, to, children, onClick, ...rest }) {
  const { navigate } = useRouter();

  function handleClick(e) {
    if (onClick) onClick(e);
    if (e.defaultPrevented) return;
    if (!href || /^(https?:)?\/\//.test(href) || href.indexOf('mailto:') === 0 || href.indexOf('tel:') === 0) return;
    const key = to || resolvePageKey(href);
    if (!key || !PAGE_KEYS.includes(key)) return; // not an internal page link
    e.preventDefault();
    const anchor = href.indexOf('#') !== -1 ? href.split('#')[1] : null;
    navigate(key, anchor);
  }

  return (
    <a href={href} onClick={handleClick} {...rest}>
      {children}
    </a>
  );
}
