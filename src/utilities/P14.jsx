function P14({ children, className = "", style = {}, ...props }) {
  return (
    <p className={className} style={{ fontSize: "0.875rem", ...style }} {...props}>
      {children}
    </p>
  );
}

export function P14B({ children, className = "", style = {}, ...props }) {
  return (
    <p
      className={className}
      style={{ fontSize: "0.875rem", fontWeight: 700, ...style }}
      {...props}
    >
      {children}
    </p>
  );
}

export default P14;
