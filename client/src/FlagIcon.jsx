import { FLAG_SVG } from './flag.js';

export default function FlagIcon({ size = 16, dim = false }) {
  return (
    <span
      className={dim ? 'flag-icon dim' : 'flag-icon'}
      style={{ width: size * 0.75, height: size }}
      dangerouslySetInnerHTML={{ __html: FLAG_SVG }}
    />
  );
}
