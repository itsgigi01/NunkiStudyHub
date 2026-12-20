import "./Input.scss";

export default function Input({ label, error, variant = "boxed", className = "", ...props }) {
  return (
    <div className={`field field-${variant}`}>
      {label && <label htmlFor={props.id || props.name}>{label}</label>}
      <input id={props.id || props.name} className={className} {...props} />
      {error && <p className="error-text">{error}</p>}
    </div>
  );
}
