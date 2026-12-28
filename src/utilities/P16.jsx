function P16({ children, className = "", style = {}, ...props }) {
  return (
    <p className={className} style={{ fontSize: "1rem", ...style }} {...props}>
      {children}
    </p>
  );
}

export function P16B({ children, className = "", style = {}, ...props }) {
  return (
    <p
      className={className}
      style={{ fontSize: "1rem", fontWeight: 700, ...style }}
      {...props}
    >
      {children}
    </p>
  );
}

export default P16;
