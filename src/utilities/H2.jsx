function H2({ children, className = "", style = {}, ...props }) {
  return (
    <h2 className={className} style={{ fontSize: "2.8rem", ...style }} {...props}>
      {children}
    </h2>
  );
}

export function H2B({ children, className = "", style = {}, ...props }) {
  return (
    <h2
      className={className}
      style={{ fontSize: "2.5rem", fontWeight: 900, ...style }}
      {...props}
    >
      {children}
    </h2>
  );
}

export default H2;
