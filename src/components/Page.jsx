import { useRouter } from '../context/RouterContext';

/* One <section class="page">; only the active page is displayed. */
export default function Page({ name, children }) {
  const { page } = useRouter();
  return (
    <section className="page" id={'page-' + name} data-page={name} style={{ display: page === name ? 'block' : 'none' }}>
      {children}
    </section>
  );
}
