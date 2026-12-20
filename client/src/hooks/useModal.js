import { useState, useCallback } from "react";

export function useModal() {
  const [open, setOpen] = useState(false);
  const [data, setData] = useState(null);
  const show = useCallback((payload = null) => { setData(payload); setOpen(true); }, []);
  const hide = useCallback(() => { setOpen(false); setData(null); }, []);
  return { open, data, show, hide };
}
