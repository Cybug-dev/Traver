type BrandLinkProps = {
  href: string;
  onClick?: () => void;
};

export default function BrandLink({ href, onClick }: BrandLinkProps) {
  return (
    <a aria-label="Wakaday home" className="wordmark" href={href} onClick={onClick}>
      <img alt="" className="wordmark-icon" height="144" src="/wakaday-mark.png" width="144" />
      Wakaday
    </a>
  );
}
