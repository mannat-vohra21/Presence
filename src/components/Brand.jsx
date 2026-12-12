import { imagesById } from '../data/images';

/* Logo mark + name. The logo comes from the IMAGES array (Topic 5). */
export default function Brand({ textClass }) {
  return (
    <>
      <span className="mark" style={{ background: 'none', boxShadow: 'none', padding: 0 }}>
        {imagesById('logo').map((img) => (
          <img key={img.id} src={img.src} alt={img.alt} style={img.style} />
        ))}
      </span>
      <span className={textClass}>Presence</span>
    </>
  );
}
