// The "been here" mark: a glowing teal spot (grey when not visited).
export default function SpotIcon({ size = 12, dim = false }) {
  return <span className={dim ? 'spot-icon dim' : 'spot-icon'} style={{ width: size, height: size }} />;
}
