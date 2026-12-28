function H1({ children, className = "", style = {}, ...props }) {
  return (
    <h1 className={className} style={{ fontSize: "3.6rem", ...style }} {...props}>
      {children}
    </h1>
  );
}

export function H1B({ children, className = "", style = {}, ...props }) {
  return (
    <h1
      className={className}
      style={{ fontSize: "3.2rem", fontWeight: 900, ...style }}
      {...props}
    >
      {children}
    </h1>
  );
}

export default H1;
