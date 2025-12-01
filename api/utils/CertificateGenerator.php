<?php
/**
 * Certificate Generator
 * Campus Event Management System
 * 
 * Simple certificate generation using GD library
 * For production, consider using TCPDF or FPDF
 */

class CertificateGenerator {
    private $width = 1200;
    private $height = 850;
    private $outputPath;

    public function __construct() {
        $this->outputPath = defined('CERTIFICATE_PATH') ? CERTIFICATE_PATH : dirname(__DIR__, 2) . '/uploads/certificates/';
        $this->ensureDirectory();
    }

    /**
     * Generate certificate
     */
    public function generate($data, $filename = null) {
        $filename = $filename ?? uniqid('cert_', true);
        $filename = preg_replace('/[^a-zA-Z0-9_-]/', '', $filename);
        $filepath = $this->outputPath . $filename . '.png';

        // Create image
        $image = imagecreatetruecolor($this->width, $this->height);
        
        // Colors
        $white = imagecolorallocate($image, 255, 255, 255);
        $gold = imagecolorallocate($image, 212, 175, 55);
        $darkBlue = imagecolorallocate($image, 30, 60, 114);
        $lightBlue = imagecolorallocate($image, 42, 82, 152);
        $gray = imagecolorallocate($image, 100, 100, 100);
        $black = imagecolorallocate($image, 0, 0, 0);

        // Fill background
        imagefill($image, 0, 0, $white);

        // Draw border
        $borderWidth = 15;
        imagerectangle($image, $borderWidth, $borderWidth, 
            $this->width - $borderWidth, $this->height - $borderWidth, $gold);
        imagerectangle($image, $borderWidth + 5, $borderWidth + 5, 
            $this->width - $borderWidth - 5, $this->height - $borderWidth - 5, $darkBlue);

        // Draw decorative corners
        $this->drawCorner($image, 30, 30, $gold);
        $this->drawCorner($image, $this->width - 30, 30, $gold);
        $this->drawCorner($image, 30, $this->height - 30, $gold);
        $this->drawCorner($image, $this->width - 30, $this->height - 30, $gold);

        // Title - "Certificate of Participation"
        $titleY = 120;
        $this->drawCenteredText($image, "CERTIFICATE", 5, $titleY, $darkBlue);
        $this->drawCenteredText($image, "OF PARTICIPATION", 4, $titleY + 50, $lightBlue);

        // Decorative line
        imageline($image, 300, $titleY + 90, $this->width - 300, $titleY + 90, $gold);
        imageline($image, 350, $titleY + 95, $this->width - 350, $titleY + 95, $gold);

        // "This is to certify that"
        $this->drawCenteredText($image, "This is to certify that", 3, 270, $gray);

        // Participant name
        $name = strtoupper($data['name'] ?? 'PARTICIPANT NAME');
        $this->drawCenteredText($image, $name, 5, 330, $darkBlue);

        // Underline for name
        $nameWidth = strlen($name) * 18;
        $lineStart = ($this->width - $nameWidth) / 2 - 20;
        $lineEnd = ($this->width + $nameWidth) / 2 + 20;
        imageline($image, $lineStart, 360, $lineEnd, 360, $gold);

        // Student ID
        if (!empty($data['student_id'])) {
            $this->drawCenteredText($image, "Student ID: " . $data['student_id'], 3, 390, $gray);
        }

        // "has successfully participated in"
        $this->drawCenteredText($image, "has successfully participated in", 3, 430, $gray);

        // Event title
        $eventTitle = $data['event_title'] ?? 'EVENT TITLE';
        $this->drawCenteredText($image, $eventTitle, 4, 490, $lightBlue);

        // Event date
        $eventDate = isset($data['event_date']) ? date('F j, Y', strtotime($data['event_date'])) : date('F j, Y');
        $this->drawCenteredText($image, "held on " . $eventDate, 3, 540, $gray);

        // Decorative line
        imageline($image, 300, 580, $this->width - 300, 580, $gold);

        // Certificate number
        $certNumber = $data['certificate_number'] ?? 'CERT-0000';
        $this->drawCenteredText($image, "Certificate No: " . $certNumber, 2, 620, $gray);

        // Date issued
        $this->drawCenteredText($image, "Issued on: " . date('F j, Y'), 2, 650, $gray);

        // Signature lines
        $signY = 720;
        imageline($image, 200, $signY, 450, $signY, $black);
        imageline($image, 750, $signY, 1000, $signY, $black);
        
        $this->drawCenteredTextAt($image, "Event Organizer", 2, 325, $signY + 20, $gray);
        $this->drawCenteredTextAt($image, "System Administrator", 2, 875, $signY + 20, $gray);

        // Footer
        $this->drawCenteredText($image, defined('APP_NAME') ? APP_NAME : 'Campus Event Management System', 2, $this->height - 50, $gray);

        // Save image
        imagepng($image, $filepath, 9);
        imagedestroy($image);

        return $this->getPublicUrl($filename . '.png');
    }

    /**
     * Draw centered text
     */
    private function drawCenteredText($image, $text, $font, $y, $color) {
        $textWidth = imagefontwidth($font) * strlen($text);
        $x = ($this->width - $textWidth) / 2;
        imagestring($image, $font, $x, $y, $text, $color);
    }

    /**
     * Draw centered text at specific x
     */
    private function drawCenteredTextAt($image, $text, $font, $centerX, $y, $color) {
        $textWidth = imagefontwidth($font) * strlen($text);
        $x = $centerX - ($textWidth / 2);
        imagestring($image, $font, $x, $y, $text, $color);
    }

    /**
     * Draw decorative corner
     */
    private function drawCorner($image, $x, $y, $color) {
        $size = 20;
        imagefilledellipse($image, $x, $y, $size, $size, $color);
    }

    /**
     * Get public URL for certificate
     */
    private function getPublicUrl($filename) {
        return APP_URL . '/uploads/certificates/' . $filename;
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
     * Delete certificate file
     */
    public function delete($filename) {
        $filepath = $this->outputPath . $filename;
        if (file_exists($filepath)) {
            return unlink($filepath);
        }
        return false;
    }
}

