function H5({ children, className = "", style = {}, ...props }) {
  return (
    <h5 className={className} style={{ fontSize: "1.5rem", ...style }} {...props}>
      {children}
    </h5>
  );
}

export function H5B({ children, className = "", style = {}, ...props }) {
  return (
    <h5
      className={className}
      style={{ fontSize: "1.4rem", fontWeight: 700, ...style }}
      {...props}
    >
      {children}
    </h5>
  );
}

export default H5;
