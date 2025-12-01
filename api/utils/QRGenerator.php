<?php
/**
 * QR Code Generator
 * Campus Event Management System
 * 
 * Uses a simple QR code generation approach
 * For production, consider using phpqrcode library
 */

class QRGenerator {
    private $size;
    private $outputPath;

    public function __construct($size = 300) {
        $this->size = $size;
        $this->outputPath = defined('QR_CODE_PATH') ? QR_CODE_PATH : dirname(__DIR__, 2) . '/uploads/qrcodes/';
        $this->ensureDirectory();
    }

    /**
     * Generate QR code for data
     */
    public function generate($data, $filename = null) {
        try {
            $filename = $filename ?? uniqid('qr_', true);
            $filename = preg_replace('/[^a-zA-Z0-9_-]/', '', $filename);
            $filepath = $this->outputPath . $filename . '.png';

            // Use Google Charts API for QR code generation (simple approach)
            // Note: Google Charts QR API is deprecated, consider using a local library
            $qrUrl = 'https://api.qrserver.com/v1/create-qr-code/?'
                . 'size=' . $this->size . 'x' . $this->size
                . '&data=' . urlencode($data);

            $qrImage = @file_get_contents($qrUrl);
            
            if ($qrImage === false) {
                // Fallback: try local generation if GD is available
                $qrImage = $this->generateLocalQR($data);
            }

            if ($qrImage) {
                file_put_contents($filepath, $qrImage);
                return $this->getPublicUrl($filename . '.png');
            }

            // If all else fails, return a placeholder URL or null
            error_log("QR code generation failed for: $data");
            return null;
        } catch (Exception $e) {
            error_log("QR generation error: " . $e->getMessage());
            return null;
        }
    }

    /**
     * Generate QR code locally using GD library
     * Simple implementation - for production use phpqrcode
     */
    private function generateLocalQR($data) {
        // Check if GD library is available
        if (!function_exists('imagecreatetruecolor')) {
            // GD not available - return null and skip QR generation
            error_log("GD library not available for QR code generation");
            return null;
        }
        
        // Create a placeholder image with the data encoded
        $image = imagecreatetruecolor($this->size, $this->size);
        $white = imagecolorallocate($image, 255, 255, 255);
        $black = imagecolorallocate($image, 0, 0, 0);
        
        imagefill($image, 0, 0, $white);
        
        // Draw a simple pattern (not a real QR code, just placeholder)
        // For real QR codes, install phpqrcode library
        $text = substr($data, 0, 20);
        $font = 3;
        $textWidth = imagefontwidth($font) * strlen($text);
        $textHeight = imagefontheight($font);
        $x = ($this->size - $textWidth) / 2;
        $y = ($this->size - $textHeight) / 2;
        
        imagestring($image, $font, $x, $y, $text, $black);
        
        // Add border
        imagerectangle($image, 10, 10, $this->size - 10, $this->size - 10, $black);
        
        // Add QR-like corners
        $cornerSize = 40;
        imagefilledrectangle($image, 20, 20, 20 + $cornerSize, 20 + $cornerSize, $black);
        imagefilledrectangle($image, $this->size - 20 - $cornerSize, 20, $this->size - 20, 20 + $cornerSize, $black);
        imagefilledrectangle($image, 20, $this->size - 20 - $cornerSize, 20 + $cornerSize, $this->size - 20, $black);
        
        ob_start();
        imagepng($image);
        $imageData = ob_get_clean();
        imagedestroy($image);
        
        return $imageData;
    }

    /**
     * Get public URL for QR code
     */
    private function getPublicUrl($filename) {
        return APP_URL . '/uploads/qrcodes/' . $filename;
    }

    /**
     * Ensure output directory exists
     */
    private function ensureDirectory() {
        if (!file_exists($this->outputPath)) {
            mkdir($this->outputPath, 0755, true);
        }
    }

    /**
     * Delete QR code file
     */
    public function delete($filename) {
        $filepath = $this->outputPath . $filename;
        if (file_exists($filepath)) {
            return unlink($filepath);
        }
        return false;
    }

    /**
     * Regenerate QR code for event
     */
    public function regenerate($eventId, $data) {
        // Delete old QR code if exists
        $this->delete("event_$eventId.png");
        
        // Generate new one
        return $this->generate($data, "event_$eventId");
    }
}

