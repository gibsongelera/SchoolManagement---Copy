<?php
/**
 * File Upload Handler
 * Campus Event Management System
 */

class FileUpload {
    private $allowedTypes = [];
    private $maxSize;
    private $uploadPath;
    private $errors = [];

    public function __construct($uploadPath = null) {
        $this->uploadPath = $uploadPath ?? UPLOAD_PATH;
        $this->maxSize = MAX_FILE_SIZE;
        $this->ensureDirectoryExists($this->uploadPath);
    }

    /**
     * Set allowed MIME types
     */
    public function setAllowedTypes($types) {
        $this->allowedTypes = $types;
        return $this;
    }

    /**
     * Set max file size
     */
    public function setMaxSize($size) {
        $this->maxSize = $size;
        return $this;
    }

    /**
     * Set upload path
     */
    public function setUploadPath($path) {
        $this->uploadPath = $path;
        $this->ensureDirectoryExists($path);
        return $this;
    }

    /**
     * Upload a single file
     */
    public function upload($file, $customName = null) {
        $this->errors = [];

        // Check if file was uploaded
        if (!isset($file['tmp_name']) || empty($file['tmp_name'])) {
            $this->errors[] = 'No file uploaded';
            return false;
        }

        // Check for upload errors
        if ($file['error'] !== UPLOAD_ERR_OK) {
            $this->errors[] = $this->getUploadErrorMessage($file['error']);
            return false;
        }

        // Check file size
        if ($file['size'] > $this->maxSize) {
            $this->errors[] = 'File size exceeds maximum allowed size';
            return false;
        }

        // Check file type
        $finfo = finfo_open(FILEINFO_MIME_TYPE);
        $mimeType = finfo_file($finfo, $file['tmp_name']);
        finfo_close($finfo);

        if (!empty($this->allowedTypes) && !in_array($mimeType, $this->allowedTypes)) {
            $this->errors[] = 'File type not allowed';
            return false;
        }

        // Generate unique filename
        $extension = pathinfo($file['name'], PATHINFO_EXTENSION);
        $filename = $customName ?? $this->generateFilename($extension);

        // Move uploaded file
        $destination = $this->uploadPath . $filename;
        
        if (!move_uploaded_file($file['tmp_name'], $destination)) {
            $this->errors[] = 'Failed to move uploaded file';
            return false;
        }

        return [
            'filename' => $filename,
            'path' => $destination,
            'url' => $this->getFileUrl($filename),
            'size' => $file['size'],
            'mime_type' => $mimeType,
            'original_name' => $file['name']
        ];
    }

    /**
     * Upload multiple files
     */
    public function uploadMultiple($files) {
        $results = [];
        
        // Reformat files array if needed
        if (isset($files['name']) && is_array($files['name'])) {
            $fileCount = count($files['name']);
            for ($i = 0; $i < $fileCount; $i++) {
                $file = [
                    'name' => $files['name'][$i],
                    'type' => $files['type'][$i],
                    'tmp_name' => $files['tmp_name'][$i],
                    'error' => $files['error'][$i],
                    'size' => $files['size'][$i]
                ];
                $result = $this->upload($file);
                if ($result) {
                    $results[] = $result;
                }
            }
        }

        return $results;
    }

    /**
     * Delete a file
     */
    public function delete($filename) {
        $path = $this->uploadPath . $filename;
        
        if (file_exists($path)) {
            return unlink($path);
        }
        
        return false;
    }

    /**
     * Generate unique filename
     */
    private function generateFilename($extension) {
        return uniqid('file_', true) . '_' . time() . '.' . strtolower($extension);
    }

    /**
     * Get file URL
     */
    private function getFileUrl($filename) {
        $relativePath = str_replace(dirname(__DIR__, 2) . '/', '', $this->uploadPath);
        return APP_URL . '/' . $relativePath . $filename;
    }

    /**
     * Ensure directory exists
     */
    private function ensureDirectoryExists($path) {
        if (!file_exists($path)) {
            mkdir($path, 0755, true);
        }
    }

    /**
     * Get upload error message
     */
    private function getUploadErrorMessage($errorCode) {
        $messages = [
            UPLOAD_ERR_INI_SIZE => 'File exceeds upload_max_filesize directive',
            UPLOAD_ERR_FORM_SIZE => 'File exceeds MAX_FILE_SIZE directive',
            UPLOAD_ERR_PARTIAL => 'File was only partially uploaded',
            UPLOAD_ERR_NO_FILE => 'No file was uploaded',
            UPLOAD_ERR_NO_TMP_DIR => 'Missing a temporary folder',
            UPLOAD_ERR_CANT_WRITE => 'Failed to write file to disk',
            UPLOAD_ERR_EXTENSION => 'A PHP extension stopped the file upload'
        ];

        return $messages[$errorCode] ?? 'Unknown upload error';
    }

    /**
     * Get errors
     */
    public function getErrors() {
        return $this->errors;
    }

    /**
     * Upload image with optional resizing
     */
    public function uploadImage($file, $maxWidth = null, $maxHeight = null) {
        $this->setAllowedTypes(ALLOWED_IMAGE_TYPES);
        $result = $this->upload($file);

        if ($result && ($maxWidth || $maxHeight)) {
            $this->resizeImage($result['path'], $maxWidth, $maxHeight);
        }

        return $result;
    }

    /**
     * Resize image
     */
    private function resizeImage($path, $maxWidth, $maxHeight) {
        list($width, $height, $type) = getimagesize($path);

        if ($maxWidth && $width > $maxWidth) {
            $ratio = $maxWidth / $width;
            $newWidth = $maxWidth;
            $newHeight = $height * $ratio;
        } elseif ($maxHeight && $height > $maxHeight) {
            $ratio = $maxHeight / $height;
            $newWidth = $width * $ratio;
            $newHeight = $maxHeight;
        } else {
            return; // No resize needed
        }

        $source = $this->createImageFromFile($path, $type);
        $destination = imagecreatetruecolor($newWidth, $newHeight);

        // Preserve transparency for PNG and GIF
        if ($type == IMAGETYPE_PNG || $type == IMAGETYPE_GIF) {
            imagecolortransparent($destination, imagecolorallocatealpha($destination, 0, 0, 0, 127));
            imagealphablending($destination, false);
            imagesavealpha($destination, true);
        }

        imagecopyresampled($destination, $source, 0, 0, 0, 0, $newWidth, $newHeight, $width, $height);
        $this->saveImage($destination, $path, $type);

        imagedestroy($source);
        imagedestroy($destination);
    }

    /**
     * Create image from file
     */
    private function createImageFromFile($path, $type) {
        switch ($type) {
            case IMAGETYPE_JPEG:
                return imagecreatefromjpeg($path);
            case IMAGETYPE_PNG:
                return imagecreatefrompng($path);
            case IMAGETYPE_GIF:
                return imagecreatefromgif($path);
            case IMAGETYPE_WEBP:
                return imagecreatefromwebp($path);
            default:
                return false;
        }
    }

    /**
     * Save image to file
     */
    private function saveImage($image, $path, $type) {
        switch ($type) {
            case IMAGETYPE_JPEG:
                imagejpeg($image, $path, 85);
                break;
            case IMAGETYPE_PNG:
                imagepng($image, $path, 8);
                break;
            case IMAGETYPE_GIF:
                imagegif($image, $path);
                break;
            case IMAGETYPE_WEBP:
                imagewebp($image, $path, 85);
                break;
        }
    }
}

