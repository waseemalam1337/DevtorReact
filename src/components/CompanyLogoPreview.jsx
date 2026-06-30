import { useEffect, useState } from 'react'
import { getUploadUrl } from '../config/api'

export default function CompanyLogoPreview({ logoPath, file }) {
  const [src, setSrc] = useState(null)

  useEffect(() => {
    if (file) {
      const objectUrl = URL.createObjectURL(file)
      setSrc(objectUrl)
      return () => URL.revokeObjectURL(objectUrl)
    }

    if (!logoPath) {
      setSrc(null)
      return undefined
    }

    setSrc(getUploadUrl(logoPath))
    return undefined
  }, [logoPath, file])

  if (!src) return null

  return (
    <div className="cs-logo-preview">
      <img
        src={src}
        alt="Company logo"
        onError={() => setSrc(null)}
      />
    </div>
  )
}
