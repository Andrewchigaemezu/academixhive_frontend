function P18({ children, className = "", style = {}, ...props }) {
  return (
    <p className={className} style={{ fontSize: "1.125rem", ...style }} {...props}>
      {children}
    </p>
  );
}

export function P18B({ children, className = "", style = {}, ...props }) {
  return (
    <p
      className={className}
      style={{ fontSize: "1.125rem", fontWeight: 700, ...style }}
      {...props}
    >
      {children}
    </p>
  );
}

export default P18;
