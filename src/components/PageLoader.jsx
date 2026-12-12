/* Pure-CSS loading screen shown before the homepage, fades out by itself. */
export default function PageLoader() {
  return (
    <div className="page-loader" aria-hidden="true">
      <div className="page-loader-inner">
        <span className="page-loader-logo">Presence</span>
        <div className="page-loader-track"><span className="page-loader-bar"></span></div>
      </div>
    </div>
  );
}
