'use client'

import React, { useCallback, useEffect, useRef, useState } from 'react'
import { useForm, useFormFields } from '@payloadcms/ui'
import './styles.scss'

type TeamCategory = 'founder' | 'core' | 'contributor'
type EditorMode = 'focal' | 'crop'

interface MediaDoc {
  id: number | string
  url?: string | null
  filename?: string | null
  alt?: string | null
  width?: number | null
  height?: number | null
  focalX?: number | null
  focalY?: number | null
}

const CROP_VIEWPORT = 240
const CROP_OUTPUT_SIZE = 800

const TIER_LABELS: Record<TeamCategory, string> = {
  founder: 'Co-Founder',
  core: 'Topluluk Yöneticisi',
  contributor: 'Topluluk Elçisi',
}

function normalizeCategory(val: unknown): TeamCategory {
  if (val === 'founder' || val === 'core' || val === 'contributor') return val
  return 'contributor'
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return 'LU'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return `${parts[0][0] ?? ''}${parts[parts.length - 1][0] ?? ''}`.toUpperCase()
}

function clamp(val: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, val))
}

export const TeamProfilePreview: React.FC = () => {
  const { dispatchFields, setModified } = useForm()

  const name = useFormFields(([fields]) => String(fields.name?.value || ''))
  const category = normalizeCategory(useFormFields(([fields]) => fields.category?.value))
  const title = useFormFields(([fields]) => String(fields.title?.value || ''))
  const occupation = useFormFields(([fields]) => String(fields.occupation?.value || ''))
  const bio = useFormFields(([fields]) => String(fields.bio?.value || ''))
  const rawAvatar = useFormFields(([fields]) => fields.avatar?.value)
  const avatarUrlField = useFormFields(([fields]) => String(fields.avatarUrl?.value || ''))

  const avatarId =
    typeof rawAvatar === 'object' && rawAvatar !== null
      ? (rawAvatar as any).id
      : rawAvatar || null

  const [mode, setMode] = useState<EditorMode>('focal')
  const [mediaDoc, setMediaDoc] = useState<MediaDoc | null>(null)
  const [loadingMedia, setLoadingMedia] = useState(false)

  // Odak noktası durumu (%)
  const [focalX, setFocalX] = useState<number>(50)
  const [focalY, setFocalY] = useState<number>(50)
  const [savingFocal, setSavingFocal] = useState(false)

  // 1:1 Kırpma durumu
  const [naturalSize, setNaturalSize] = useState<{ w: number; h: number }>({ w: 0, h: 0 })
  const [zoom, setZoom] = useState<number>(1)
  const [rotation, setRotation] = useState<number>(0)
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 })
  const [savingCrop, setSavingCrop] = useState(false)

  const [statusMsg, setStatusMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null,
  )

  const focalBoxRef = useRef<HTMLDivElement>(null)
  const focalDraggingRef = useRef(false)

  const cropImgRef = useRef<HTMLImageElement>(null)
  const cropDragRef = useRef<{
    active: boolean
    startX: number
    startY: number
    originPanX: number
    originPanY: number
  }>({ active: false, startX: 0, startY: 0, originPanX: 0, originPanY: 0 })

  // Seçili medya kaydını çek
  useEffect(() => {
    if (!avatarId) {
      setMediaDoc(null)
      setFocalX(50)
      setFocalY(50)
      return
    }

    let cancelled = false
    setLoadingMedia(true)
    setStatusMsg(null)

    fetch(`/api/media/${avatarId}?depth=0`, { credentials: 'include' })
      .then((res) => (res.ok ? res.json() : null))
      .then((doc: MediaDoc | null) => {
        if (cancelled) return
        setMediaDoc(doc)
        setFocalX(typeof doc?.focalX === 'number' ? doc.focalX : 50)
        setFocalY(typeof doc?.focalY === 'number' ? doc.focalY : 50)
        setZoom(1)
        setRotation(0)
        setPan({ x: 0, y: 0 })
      })
      .catch(() => {
        if (!cancelled) setMediaDoc(null)
      })
      .finally(() => {
        if (!cancelled) setLoadingMedia(false)
      })

    return () => {
      cancelled = true
    }
  }, [avatarId])

  const imageSrc = mediaDoc?.url || avatarUrlField.trim() || ''
  const canEditMedia = Boolean(mediaDoc?.id && mediaDoc?.url)

  // Kırpıcı ölçek ve sınır hesapları
  const effW = rotation % 180 === 0 ? naturalSize.w : naturalSize.h
  const effH = rotation % 180 === 0 ? naturalSize.h : naturalSize.w
  const baseScale =
    effW > 0 && effH > 0 ? Math.max(CROP_VIEWPORT / effW, CROP_VIEWPORT / effH) : 1
  const currentScale = baseScale * zoom
  const dispW = effW * currentScale
  const dispH = effH * currentScale
  const maxPanX = Math.max(0, (dispW - CROP_VIEWPORT) / 2)
  const maxPanY = Math.max(0, (dispH - CROP_VIEWPORT) / 2)

  // Zoom veya döndürme değişince pan değerini sınırlar içinde tut
  useEffect(() => {
    setPan((prev) => ({
      x: clamp(prev.x, -maxPanX, maxPanX),
      y: clamp(prev.y, -maxPanY, maxPanY),
    }))
  }, [maxPanX, maxPanY])

  // Odak noktası pointer etkileşimi
  const updateFocalFromEvent = useCallback((clientX: number, clientY: number) => {
    const el = focalBoxRef.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    if (rect.width === 0 || rect.height === 0) return
    const x = clamp(Math.round(((clientX - rect.left) / rect.width) * 100), 0, 100)
    const y = clamp(Math.round(((clientY - rect.top) / rect.height) * 100), 0, 100)
    setFocalX(x)
    setFocalY(y)
  }, [])

  const handleFocalPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId)
    focalDraggingRef.current = true
    setStatusMsg(null)
    updateFocalFromEvent(e.clientX, e.clientY)
  }

  const handleFocalPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!focalDraggingRef.current) return
    updateFocalFromEvent(e.clientX, e.clientY)
  }

  const handleFocalPointerUp = () => {
    focalDraggingRef.current = false
  }

  const handleSaveFocal = async () => {
    if (!mediaDoc?.id) return
    setSavingFocal(true)
    setStatusMsg(null)
    try {
      const res = await fetch(`/api/media/${mediaDoc.id}`, {
        method: 'PATCH',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ focalX, focalY }),
      })
      if (!res.ok) throw new Error('Odak noktası kaydedilemedi')
      setStatusMsg({
        type: 'success',
        text: `Odak noktası (%${focalX}, %${focalY}) kaydedildi.`,
      })
    } catch (err: any) {
      setStatusMsg({
        type: 'error',
        text: err?.message || 'Odak noktası kaydedilirken bir hata oluştu.',
      })
    } finally {
      setSavingFocal(false)
    }
  }

  // Kırpıcı sürükleme etkileşimi
  const handleCropPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId)
    setStatusMsg(null)
    cropDragRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      originPanX: pan.x,
      originPanY: pan.y,
    }
  }

  const handleCropPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!cropDragRef.current.active) return
    const dx = e.clientX - cropDragRef.current.startX
    const dy = e.clientY - cropDragRef.current.startY
    setPan({
      x: clamp(cropDragRef.current.originPanX + dx, -maxPanX, maxPanX),
      y: clamp(cropDragRef.current.originPanY + dy, -maxPanY, maxPanY),
    })
  }

  const handleCropPointerUp = () => {
    cropDragRef.current.active = false
  }

  const handleResetCrop = () => {
    setZoom(1)
    setRotation(0)
    setPan({ x: 0, y: 0 })
    setStatusMsg(null)
  }

  const handleSaveCroppedImage = async () => {
    const imgEl = cropImgRef.current
    if (!imgEl || !naturalSize.w || !naturalSize.h) return

    setSavingCrop(true)
    setStatusMsg(null)

    try {
      const canvas = document.createElement('canvas')
      canvas.width = CROP_OUTPUT_SIZE
      canvas.height = CROP_OUTPUT_SIZE
      const ctx = canvas.getContext('2d')
      if (!ctx) throw new Error('Canvas bağlamı oluşturulamadı')

      const ratio = CROP_OUTPUT_SIZE / CROP_VIEWPORT
      ctx.fillStyle = '#10141c'
      ctx.fillRect(0, 0, CROP_OUTPUT_SIZE, CROP_OUTPUT_SIZE)
      ctx.save()
      ctx.translate(CROP_OUTPUT_SIZE / 2 + pan.x * ratio, CROP_OUTPUT_SIZE / 2 + pan.y * ratio)
      ctx.rotate((rotation * Math.PI) / 180)
      ctx.drawImage(
        imgEl,
        (-naturalSize.w * currentScale * ratio) / 2,
        (-naturalSize.h * currentScale * ratio) / 2,
        naturalSize.w * currentScale * ratio,
        naturalSize.h * currentScale * ratio,
      )
      ctx.restore()

      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob((b) => resolve(b), 'image/webp', 0.92),
      )
      if (!blob) throw new Error('Kırpılmış görsel üretilemedi')

      const baseSlug = (name || mediaDoc?.filename || 'profil')
        .toLowerCase()
        .replace(/[^a-z0-9]+/gi, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 40)
      const fileName = `${baseSlug || 'profil'}-cropped-${Date.now()}.webp`

      const formData = new FormData()
      formData.append('file', blob, fileName)
      formData.append(
        '_payload',
        JSON.stringify({
          alt: mediaDoc?.alt || (name ? `${name} profil fotoğrafı` : 'Ekip üyesi profil fotoğrafı'),
        }),
      )

      const uploadRes = await fetch('/api/media', {
        method: 'POST',
        credentials: 'include',
        body: formData,
      })

      if (!uploadRes.ok) {
        const errBody = await uploadRes.text()
        throw new Error(`Yükleme hatası (${uploadRes.status}): ${errBody.slice(0, 120)}`)
      }

      const created = await uploadRes.json()
      const newDoc: MediaDoc = created?.doc || created
      if (!newDoc?.id) throw new Error('Yeni medya kaydı alınamadı')

      dispatchFields({
        type: 'UPDATE',
        path: 'avatar',
        value: newDoc.id,
      })
      setModified(true)
      setMediaDoc(newDoc)
      setFocalX(50)
      setFocalY(50)
      setZoom(1)
      setRotation(0)
      setPan({ x: 0, y: 0 })
      setMode('focal')
      setStatusMsg({
        type: 'success',
        text: 'Kırpılmış 1:1 fotoğraf yüklendi ve Profil Fotoğrafı alanına bağlandı. Ekip üyesini kaydetmeyi unutma.',
      })
    } catch (err: any) {
      setStatusMsg({
        type: 'error',
        text: err?.message || 'Kırpma işlemi sırasında bir hata oluştu.',
      })
    } finally {
      setSavingCrop(false)
    }
  }

  // Hem kart (84px) hem modal (116px) için ortak canlı avatar render'ı
  const renderLiveAvatar = (sizePx: number, radiusPx: number) => {
    const innerSize = sizePx - 10 // padding 2px + mat padding 3px her kenarda
    const cropRatio = innerSize / CROP_VIEWPORT

    return (
      <div
        className={`team-preview-avatar-frame tier-${category}`}
        style={{ width: sizePx, height: sizePx, borderRadius: radiusPx }}
      >
        <div
          className="team-preview-avatar-mat"
          style={{ borderRadius: Math.max(radiusPx - 2, 6) }}
        >
          <div
            className="team-preview-avatar-media"
            style={{ borderRadius: Math.max(radiusPx - 5, 4) }}
          >
            {imageSrc ? (
              mode === 'crop' && naturalSize.w > 0 ? (
                <img
                  src={imageSrc}
                  alt={name || 'Önizleme'}
                  style={{
                    position: 'absolute',
                    top: '50%',
                    left: '50%',
                    width: naturalSize.w * currentScale * cropRatio,
                    height: naturalSize.h * currentScale * cropRatio,
                    maxWidth: 'none',
                    maxHeight: 'none',
                    transform: `translate(calc(-50% + ${pan.x * cropRatio}px), calc(-50% + ${pan.y * cropRatio}px)) rotate(${rotation}deg)`,
                    transformOrigin: 'center center',
                    pointerEvents: 'none',
                  }}
                />
              ) : (
                <img
                  src={imageSrc}
                  alt={name || 'Önizleme'}
                  style={{
                    width: '100%',
                    height: '100%',
                    objectFit: 'cover',
                    objectPosition: `${focalX}% ${focalY}%`,
                    display: 'block',
                  }}
                />
              )
            ) : (
              <span className="team-preview-avatar-initials">
                {getInitials(name || 'LU')}
              </span>
            )}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="team-preview-panel">
      <div className="team-preview-header">
        <div className="team-preview-title-wrap">
          <span className="team-preview-title">Profil Fotoğrafı Düzenleyici & Canlı Önizleme</span>
          <span className="team-preview-subtitle">
            Fotoğrafın /biz-kimiz kartında ve detay penceresinde nasıl görüneceğini anlık gör, kırp veya odak noktasını ayarla.
          </span>
        </div>

        <div className="team-preview-tabs" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'focal'}
            className={`team-preview-tab ${mode === 'focal' ? 'is-active' : ''}`}
            onClick={() => {
              setMode('focal')
              setStatusMsg(null)
            }}
          >
            Odak Noktası
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'crop'}
            className={`team-preview-tab ${mode === 'crop' ? 'is-active' : ''}`}
            onClick={() => {
              setMode('crop')
              setStatusMsg(null)
            }}
          >
            1:1 Kırp &amp; Düzenle
          </button>
        </div>
      </div>

      <div className="team-preview-body">
        {/* Sol Sütun: Canlı Site Önizlemesi */}
        <div className="team-preview-section">
          <span className="team-preview-section-label">Sitede Nasıl Görünecek (/biz-kimiz)</span>
          <div className="team-preview-stage">
            <div className="team-preview-card-mock">
              <div className="team-preview-card-top">
                {renderLiveAvatar(category === 'founder' ? 88 : 80, category === 'founder' ? 20 : 18)}
                <span className={`team-preview-tier-pill tier-${category}`}>
                  {TIER_LABELS[category]}
                </span>
              </div>

              <div className="team-preview-card-info">
                <h4 className="team-preview-card-name">{name.trim() || 'Ad Soyad'}</h4>
                {(title.trim() || occupation.trim()) && (
                  <div className="team-preview-card-meta">
                    {title.trim() && <span className="team-preview-card-role">{title.trim()}</span>}
                    {occupation.trim() && <span>• {occupation.trim()}</span>}
                  </div>
                )}
                {bio.trim() && <p className="team-preview-card-bio">{bio.trim()}</p>}
              </div>
            </div>

            <div className="team-preview-modal-row">
              {renderLiveAvatar(116, 24)}
              <div className="team-preview-modal-caption">
                <strong>Detay Penceresi (Modal) Avatarı</strong>
                <span>116 × 116 px yuvarlatılmış kare çerçeve</span>
                {mode === 'focal' && imageSrc && (
                  <span>Odak: X %{focalX} • Y %{focalY}</span>
                )}
                {mode === 'crop' && imageSrc && (
                  <span>
                    Yakınlaştırma: {zoom.toFixed(2)}x {rotation ? `• ${rotation}°` : ''}
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Sağ Sütun: Odak Noktası veya 1:1 Kırpıcı */}
        <div className="team-preview-section">
          <span className="team-preview-section-label">
            {mode === 'focal' ? 'Odak Noktası Ayarı' : '1:1 Kare Kırpma Aracı'}
          </span>

          <div className="team-preview-tool-box">
            {loadingMedia ? (
              <div className="team-preview-empty">Fotoğraf yükleniyor…</div>
            ) : !imageSrc ? (
              <div className="team-preview-empty">
                Önce yukarıdaki <strong>Profil Fotoğrafı</strong> alanından bir görsel yükle veya seç.
              </div>
            ) : mode === 'focal' ? (
              <>
                <div
                  ref={focalBoxRef}
                  className="team-focal-canvas"
                  onPointerDown={handleFocalPointerDown}
                  onPointerMove={handleFocalPointerMove}
                  onPointerUp={handleFocalPointerUp}
                  onPointerCancel={handleFocalPointerUp}
                  title="Odak noktasını ayarlamak için tıkla veya sürükle"
                >
                  <img src={imageSrc} alt={name || 'Odak noktası'} />
                  <span
                    className="team-focal-marker"
                    style={{ left: `${focalX}%`, top: `${focalY}%` }}
                  />
                </div>

                <div className="team-preview-hint">
                  Görsel üzerinde yüzün ortasına tıkla veya sürükle. Soldaki kart ve modal önizlemeleri anında güncellenir.
                </div>

                <div className="team-preview-actions">
                  <button
                    type="button"
                    className="team-preview-btn"
                    onClick={() => {
                      setFocalX(50)
                      setFocalY(50)
                      setStatusMsg(null)
                    }}
                  >
                    Ortala (50 / 50)
                  </button>
                  <button
                    type="button"
                    className="team-preview-btn is-primary"
                    disabled={!canEditMedia || savingFocal}
                    onClick={handleSaveFocal}
                  >
                    {savingFocal ? 'Kaydediliyor…' : 'Odağı Kaydet'}
                  </button>
                </div>

                {!canEditMedia && (
                  <div className="team-preview-hint">
                    Harici URL kullanıyorsun. Odak kaydetmek veya kırpmak için görseli yukarıdaki{' '}
                    <strong>Profil Fotoğrafı</strong> alanına yüklemen gerekir.
                  </div>
                )}
              </>
            ) : (
              <>
                <div className="team-crop-viewport-wrap">
                  <div
                    className="team-crop-viewport"
                    onPointerDown={handleCropPointerDown}
                    onPointerMove={handleCropPointerMove}
                    onPointerUp={handleCropPointerUp}
                    onPointerCancel={handleCropPointerUp}
                  >
                    <img
                      ref={cropImgRef}
                      src={imageSrc}
                      crossOrigin="anonymous"
                      alt={name || 'Kırpma'}
                      onLoad={(e) => {
                        const img = e.currentTarget
                        setNaturalSize({
                          w: img.naturalWidth || 0,
                          h: img.naturalHeight || 0,
                        })
                      }}
                      style={{
                        position: 'absolute',
                        top: '50%',
                        left: '50%',
                        width: naturalSize.w ? naturalSize.w * currentScale : '100%',
                        height: naturalSize.h ? naturalSize.h * currentScale : '100%',
                        maxWidth: 'none',
                        maxHeight: 'none',
                        transform: `translate(calc(-50% + ${pan.x}px), calc(-50% + ${pan.y}px)) rotate(${rotation}deg)`,
                        transformOrigin: 'center center',
                        pointerEvents: 'none',
                      }}
                    />
                    <div className="team-crop-grid" />
                    <div className="team-crop-guide" />
                  </div>
                </div>

                <div className="team-preview-controls">
                  <label className="team-preview-slider-row">
                    <span>Yakınlaştır</span>
                    <input
                      type="range"
                      min={1}
                      max={3}
                      step={0.02}
                      value={zoom}
                      onChange={(e) => setZoom(parseFloat(e.target.value))}
                    />
                    <span>{zoom.toFixed(2)}x</span>
                  </label>

                  <div className="team-preview-actions">
                    <button
                      type="button"
                      className="team-preview-btn"
                      onClick={() => setRotation((r) => (r + 270) % 360)}
                    >
                      ↺ 90° Sol
                    </button>
                    <button
                      type="button"
                      className="team-preview-btn"
                      onClick={() => setRotation((r) => (r + 90) % 360)}
                    >
                      ↻ 90° Sağ
                    </button>
                    <button
                      type="button"
                      className="team-preview-btn"
                      onClick={handleResetCrop}
                    >
                      Sıfırla
                    </button>
                  </div>

                  <div className="team-preview-actions">
                    <button
                      type="button"
                      className="team-preview-btn is-primary"
                      disabled={!canEditMedia || savingCrop || !naturalSize.w}
                      onClick={handleSaveCroppedImage}
                    >
                      {savingCrop ? 'Kırpılıp Yükleniyor…' : '1:1 Kırp ve Profil Fotoğrafı Yap'}
                    </button>
                  </div>
                </div>

                {!canEditMedia && (
                  <div className="team-preview-hint">
                    Kırpıp kaydetmek için fotoğrafı yukarıdaki <strong>Profil Fotoğrafı</strong>{' '}
                    alanından CMS&apos;e yüklemen gerekir.
                  </div>
                )}
              </>
            )}

            {statusMsg && (
              <div className={`team-preview-status is-${statusMsg.type}`}>{statusMsg.text}</div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
