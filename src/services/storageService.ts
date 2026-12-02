import { supabase, isSupabaseConfigured } from '../lib/supabase';

export const storageService = {
  // Compress image using canvas before upload if file is larger than 1MB
  async compressImageIfNeeded(file: File): Promise<Blob | File> {
    if (!file.type.startsWith('image/') || file.type === 'image/svg+xml' || file.size < 1024 * 1024) {
      return file;
    }

    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = (event) => {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement('canvas');
          const maxDim = 1920;
          let width = img.width;
          let height = img.height;
          if (width > maxDim || height > maxDim) {
            if (width > height) {
              height = Math.round((height * maxDim) / width);
              width = maxDim;
            } else {
              width = Math.round((width * maxDim) / height);
              height = maxDim;
            }
          }

          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          ctx?.drawImage(img, 0, 0, width, height);

          canvas.toBlob(
            (blob) => {
              if (blob) {
                resolve(blob);
              } else {
                resolve(file);
              }
            },
            'image/webp',
            0.85
          );
        };
        img.src = event.target?.result as string;
      };
      reader.readAsDataURL(file);
    });
  },

  // Read file as Data URL (used as fallback or in dev/preview mode)
  readFileAsDataUrl(file: Blob | File): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  },

  // Upload file to bucket
  async uploadFile(
    bucket: 'orders-attachments' | 'paperwork-arts' | 'company-assets',
    folder: string,
    file: File
  ): Promise<{ path: string | null; url: string | null; error?: string }> {
    try {
      const isSupportedImage = file.type.startsWith('image/') || /\.(jpe?g|png|webp|gif|heic|heif|svg)$/i.test(file.name);
      const isPdf = file.type === 'application/pdf' || /\.pdf$/i.test(file.name);
      if (!isSupportedImage && !isPdf) {
        return { path: null, url: null, error: 'Formato não suportado. Envie uma imagem ou PDF.' };
      }

      const fileToUpload = await this.compressImageIfNeeded(file);
      const cleanFileName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
      const filePath = `${folder}/${Date.now()}_${cleanFileName}`;

      // If Supabase is not configured yet or in local preview, return data URL so upload works immediately
      if (!isSupabaseConfigured) {
        const dataUrl = await this.readFileAsDataUrl(fileToUpload);
        return { path: filePath, url: dataUrl };
      }

      const { data, error } = await supabase.storage
        .from(bucket)
        .upload(filePath, fileToUpload, {
          cacheControl: '3600',
          upsert: false,
        });

      if (error) {
        console.warn('Falha no upload do Supabase Storage, usando fallback local:', error.message);
        const dataUrl = await this.readFileAsDataUrl(fileToUpload);
        return { path: filePath, url: dataUrl };
      }

      // If bucket is company-assets (public), get public URL
      if (bucket === 'company-assets') {
        const { data: publicData } = supabase.storage.from(bucket).getPublicUrl(data.path);
        return { path: data.path, url: publicData.publicUrl };
      }

      // For private buckets, generate a signed URL (valid for 1 year)
      const { data: signedData, error: signError } = await supabase.storage
        .from(bucket)
        .createSignedUrl(data.path, 31536000);

      if (signError) {
        const dataUrl = await this.readFileAsDataUrl(fileToUpload);
        return { path: data.path, url: dataUrl };
      }

      return { path: data.path, url: signedData.signedUrl };
    } catch (err: any) {
      console.warn('Erro ao processar arquivo, gerando data URL de contingência:', err);
      try {
        const dataUrl = await this.readFileAsDataUrl(file);
        return { path: `local/${Date.now()}_${file.name}`, url: dataUrl };
      } catch (fallbackErr: any) {
        return { path: null, url: null, error: err.message || 'Falha no upload do arquivo.' };
      }
    }
  },
};
