function H3({ children, className = "", style = {}, ...props }) {
  return (
    <h3 className={className} style={{ fontSize: "2.2rem", ...style }} {...props}>
      {children}
    </h3>
  );
}

export function H3B({ children, className = "", style = {}, ...props }) {
  return (
    <h3
      className={className}
      style={{ fontSize: "2rem", fontWeight: 800, ...style }}
      {...props}
    >
      {children}
    </h3>
  );
}

export default H3;
