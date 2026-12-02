import type { CollectionConfig } from 'payload'

// Ekip profilleri herkese açık okunabilir tutulur; panel giriş hesabı olan Users koleksiyonu ayrı kalır.
export const TeamMembers: CollectionConfig = {
  slug: 'team-members',
  labels: {
    singular: 'Ekip Üyesi',
    plural: 'Ekip Üyeleri',
  },
  admin: {
    useAsTitle: 'name',
    defaultColumns: ['name', 'category', 'title', 'occupation', 'sortOrder', 'isActive'],
  },
  access: {
    read: () => true,
    create: ({ req: { user } }) => Boolean(user),
    update: ({ req: { user } }) => Boolean(user),
    delete: ({ req: { user } }) => Boolean(user),
  },
  fields: [
    {
      name: 'name',
      type: 'text',
      required: true,
      label: 'Ad Soyad',
    },
    {
      name: 'category',
      type: 'select',
      required: true,
      defaultValue: 'contributor',
      label: 'Kategori',
      // Eski migration enum'larını bozmamak için DB değerlerini sabit tutup sadece etiketleri güncelliyoruz.
      options: [
        { label: 'Co-Founder (Kurucu Ortak)', value: 'founder' },
        { label: 'Topluluk Yöneticisi', value: 'core' },
        { label: 'Topluluk Elçisi', value: 'contributor' },
      ],
    },
    {
      name: 'title',
      type: 'text',
      label: 'Topluluk Rolü',
    },
    {
      name: 'occupation',
      type: 'text',
      label: 'Meslek / Uzmanlık (Ne İş Yaptığı)',
    },
    {
      name: 'avatar',
      type: 'upload',
      relationTo: 'media',
      label: 'Profil Fotoğrafı',
    },
    {
      name: 'avatarUrl',
      type: 'text',
      label: 'Harici Profil Fotoğrafı URL (Opsiyonel)',
    },
    {
      name: 'teamProfilePreview',
      type: 'ui',
      admin: {
        components: {
          Field: '@/components/TeamProfilePreview#TeamProfilePreview',
        },
      },
    },
    {
      name: 'bio',
      type: 'textarea',
      label: 'Kısa Tanıtım',
    },
    {
      name: 'linkedin',
      type: 'text',
      label: 'LinkedIn',
    },
    {
      name: 'github',
      type: 'text',
      label: 'GitHub',
    },
    {
      name: 'instagram',
      type: 'text',
      label: 'Instagram',
    },
    {
      name: 'x',
      type: 'text',
      label: 'X (Twitter)',
    },
    {
      name: 'website',
      type: 'text',
      label: 'Web Sitesi / Portfolyo',
    },
    {
      name: 'sortOrder',
      type: 'number',
      defaultValue: 0,
      label: 'Sıralama',
      admin: {
        description: 'Sıralama önceliği (Küçük sayılar önce çıkar)',
      },
    },
    {
      name: 'isActive',
      type: 'checkbox',
      defaultValue: true,
      label: 'Yayında mı?',
      admin: {
        description: 'Kişinin yayın izni alındıktan sonra işaretleyin.',
      },
    },
  ],
}
