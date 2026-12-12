import { hideStyle, useHidden } from '../context/FilterContext';

/* A filterable element (table row, activity item, leave card).
   Hidden with display:none when a search box / status filter excludes it. */
export default function FItem({ as: Tag = 'div', text, badge, typed, status, style, children, ...rest }) {
  const hidden = useHidden({ text, badge, typed, status });
  return (
    <Tag style={hideStyle(hidden, style)} {...rest}>
      {children}
    </Tag>
  );
}
