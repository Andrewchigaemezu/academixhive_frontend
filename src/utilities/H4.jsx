function H4({ children, className = "", style = {}, ...props }) {
  return (
    <h4 className={className} style={{ fontSize: "1.8rem", ...style }} {...props}>
      {children}
    </h4>
  );
}

export function H4B({ children, className = "", style = {}, ...props }) {
  return (
    <h4
      className={className}
      style={{ fontSize: "1.6rem", fontWeight: 800, ...style }}
      {...props}
    >
      {children}
    </h4>
  );
}

export default H4;
