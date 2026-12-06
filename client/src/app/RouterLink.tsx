import type { AnchorHTMLAttributes, Ref } from 'react'
import { Link } from 'react-router-dom'

type Props = AnchorHTMLAttributes<HTMLAnchorElement> & { ref?: Ref<HTMLAnchorElement> }

/**
 * Link component handed to Astryx's LinkProvider: in-app paths go through
 * React Router; hash links, external URLs and missing hrefs stay plain anchors.
 */
export function RouterLink({ href, ref, ...rest }: Props) {
  if (!href || href.startsWith('#') || /^[a-z][a-z0-9+.-]*:/i.test(href)) return <a href={href} ref={ref} {...rest} />
  return <Link to={href} ref={ref} {...rest} />
}
