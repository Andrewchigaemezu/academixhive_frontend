function P12({ children, className = "", style = {}, ...props }) {
  return (
    <p className={className} style={{ fontSize: "0.75rem", ...style }} {...props}>
      {children}
    </p>
  );
}

export function P12B({ children, className = "", style = {}, ...props }) {
  return (
    <p
      className={className}
      style={{ fontSize: "0.75rem", fontWeight: 700, ...style }}
      {...props}
    >
      {children}
    </p>
  );
}

export default P12;
