import { useEffect, useState } from 'react'
import { APP_NAME } from '../constants/app'
import { getUploadUrl } from '../config/api'

export default function SidebarBrand({ user }) {
  const logoPath = user?.companyLogo
  const [logoSrc, setLogoSrc] = useState(null)
  const [logoFailed, setLogoFailed] = useState(false)

  useEffect(() => {
    setLogoFailed(false)
    setLogoSrc(logoPath ? getUploadUrl(logoPath) : null)
  }, [logoPath])

  const showLogo = logoSrc && !logoFailed

  return (
    <>
      {showLogo ? (
        <div className="sidebar-brand-logo-wrap">
          <div className="sidebar-brand-logo-box">
            <img
              src={logoSrc}
              alt={user?.companyName || APP_NAME}
              className="sidebar-brand-logo-img"
              onError={() => setLogoFailed(true)}
            />
          </div>
        </div>
      ) : (
        <div className="brand-logo">
          <i className="fa-solid fa-wave-square" aria-hidden="true" /> {APP_NAME}
        </div>
      )}
    </>
  )
}
