import "./Select.scss";

export default function Select({ label, error, children, ...props }) {
  return (
    <div className="field">
      {label && <label htmlFor={props.id || props.name}>{label}</label>}
      <select id={props.id || props.name} {...props}>
        {children}
      </select>
      {error && <p className="error-text">{error}</p>}
    </div>
  );
}
