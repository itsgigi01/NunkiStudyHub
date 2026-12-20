import { useState } from "react";

export function useForm(initial = {}) {
  const [values, setValues] = useState(initial);
  const onChange = (e) => {
    const { name, value, type, checked } = e.target;
    setValues((v) => ({ ...v, [name]: type === "checkbox" ? checked : value }));
  };
  const reset = (next = initial) => setValues(next);
  return { values, setValues, onChange, reset };
}
