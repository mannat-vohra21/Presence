export default function Heatmap({ cells }) {
  return (
    <div className="heatmap">
      {cells.map((c, i) => <span key={i} className={'cell ' + c}></span>)}
    </div>
  );
}
