<?php
/**
 * Upload Controller
 * Campus Event Management System
 */

require_once __DIR__ . '/../utils/FileUpload.php';

class UploadController {
    private $db;

    public function __construct($db) {
        $this->db = $db;
    }

    /**
     * Handle file upload
     */
    public function upload($type = 'image') {
        $auth = authenticate();

        if (!isset($_FILES['file'])) {
            Response::error('No file uploaded', 400);
        }

        $uploader = new FileUpload();

        switch ($type) {
            case 'image':
            case 'avatar':
            case 'event':
                $uploader->setAllowedTypes(ALLOWED_IMAGE_TYPES);
                $uploader->setUploadPath(UPLOAD_PATH . 'images/');
                $result = $uploader->uploadImage($_FILES['file'], 1200, 1200);
                break;

            case 'logo':
                $uploader->setAllowedTypes(ALLOWED_IMAGE_TYPES);
                $uploader->setUploadPath(UPLOAD_PATH . 'logos/');
                $result = $uploader->uploadImage($_FILES['file'], 500, 500);
                break;

            case 'document':
                $uploader->setAllowedTypes(ALLOWED_DOC_TYPES);
                $uploader->setUploadPath(UPLOAD_PATH . 'documents/');
                $result = $uploader->upload($_FILES['file']);
                break;

            case 'chat':
                $uploader->setAllowedTypes(array_merge(ALLOWED_IMAGE_TYPES, ALLOWED_DOC_TYPES));
                $uploader->setUploadPath(UPLOAD_PATH . 'chat/');
                $result = $uploader->upload($_FILES['file']);
                break;

            default:
                Response::error('Invalid upload type', 400);
        }

        if (!$result) {
            Response::error('Upload failed: ' . implode(', ', $uploader->getErrors()), 400);
        }

        Response::success([
            'url' => $result['url'],
            'filename' => $result['filename'],
            'size' => $result['size'],
            'mime_type' => $result['mime_type']
        ], 'File uploaded successfully');
    }

    /**
     * Delete uploaded file
     */
    public function delete() {
        $auth = requireRole([ROLE_SUPER_ADMIN, ROLE_ORG_ADMIN]);

        $data = json_decode(file_get_contents('php://input'), true);

        if (empty($data['filename']) || empty($data['type'])) {
            Response::error('Filename and type are required', 400);
        }

        $uploader = new FileUpload();

        switch ($data['type']) {
            case 'image':
            case 'avatar':
            case 'event':
                $uploader->setUploadPath(UPLOAD_PATH . 'images/');
                break;
            case 'logo':
                $uploader->setUploadPath(UPLOAD_PATH . 'logos/');
                break;
            case 'document':
                $uploader->setUploadPath(UPLOAD_PATH . 'documents/');
                break;
            default:
                Response::error('Invalid type', 400);
        }

        if ($uploader->delete($data['filename'])) {
            Response::success(null, 'File deleted successfully');
        } else {
            Response::error('Failed to delete file', 400);
        }
    }
}

