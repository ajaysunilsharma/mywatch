package com.goatwatches.service;

import lombok.extern.slf4j.Slf4j;
import net.coobird.thumbnailator.Thumbnails;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.security.MessageDigest;
import java.time.Duration;
import java.time.ZoneOffset;
import java.time.ZonedDateTime;
import java.time.format.DateTimeFormatter;
import java.util.Arrays;
import java.util.HexFormat;
import java.util.List;
import java.util.UUID;

/**
 * Stores uploaded watch/review images either on local disk (dev) or
 * on Cloudflare R2 / any S3-compatible bucket using zero-dependency AWS SigV4.
 */
@Slf4j
@Service
public class FileStorageService {

    @Value("${storage.provider:local}")
    private String storageProvider;

    @Value("${upload.dir:/tmp/uploads}")
    private String uploadDir;

    @Value("${storage.r2.endpoint:}")
    private String r2Endpoint;

    @Value("${storage.r2.bucket:}")
    private String r2Bucket;

    @Value("${storage.r2.access-key-id:}")
    private String r2AccessKeyId;

    @Value("${storage.r2.secret-access-key:}")
    private String r2SecretAccessKey;

    @Value("${storage.r2.public-url:}")
    private String r2PublicUrl;

    @Value("${storage.r2.region:auto}")
    private String r2Region;

    private static final List<String> ALLOWED_CONTENT_TYPES = Arrays.asList(
        "image/jpeg", "image/jpg", "image/png", "image/webp"
    );

    private static final long MAX_FILE_SIZE = 5 * 1024 * 1024;
    private static final DateTimeFormatter AMZ_DATE = DateTimeFormatter.ofPattern("yyyyMMdd'T'HHmmss'Z'");
    private static final DateTimeFormatter DATE_STAMP = DateTimeFormatter.ofPattern("yyyyMMdd");

    private final HttpClient httpClient = HttpClient.newBuilder()
        .connectTimeout(Duration.ofSeconds(10))
        .build();

    public String storeFile(MultipartFile file) throws IOException {
        if (file == null || file.isEmpty()) {
            throw new IllegalArgumentException("Cannot upload empty file");
        }
        if (file.getSize() > MAX_FILE_SIZE) {
            throw new IllegalArgumentException("File size exceeds 5MB limit");
        }
        String contentType = file.getContentType();
        if (contentType == null || !ALLOWED_CONTENT_TYPES.contains(contentType.toLowerCase())) {
            throw new IllegalArgumentException("Only JPEG, PNG, and WebP images are allowed");
        }

        ProcessedImage processed = resizeImage(file, contentType);
        String ext = resolveExtension(processed.contentType());
        String fileName = UUID.randomUUID() + ext;

        if (isR2Enabled()) {
            return uploadToR2(fileName, processed.bytes(), processed.contentType());
        }
        return storeLocally(fileName, processed.bytes());
    }

    public void deleteFile(String fileUrl) {
        if (fileUrl == null || fileUrl.isBlank()) return;

        if (fileUrl.startsWith("/uploads/")) {
            try {
                String fileName = fileUrl.substring("/uploads/".length());
                Path filePath = Paths.get(uploadDir).resolve(fileName);
                Files.deleteIfExists(filePath);
            } catch (IOException e) {
                log.warn("Failed to delete local file {}: {}", fileUrl, e.getMessage());
            }
            return;
        }

        if (isR2Enabled() && !r2PublicUrl.isBlank() && fileUrl.startsWith(stripTrailingSlash(r2PublicUrl) + "/")) {
            String key = fileUrl.substring(stripTrailingSlash(r2PublicUrl).length() + 1);
            deleteFromR2(key);
        }
    }

    private boolean isR2Enabled() {
        return "r2".equalsIgnoreCase(storageProvider)
            && !r2Endpoint.isBlank()
            && !r2Bucket.isBlank()
            && !r2AccessKeyId.isBlank()
            && !r2SecretAccessKey.isBlank();
    }

    private record ProcessedImage(byte[] bytes, String contentType) {}

    private ProcessedImage resizeImage(MultipartFile file, String originalContentType) throws IOException {
        try {
            ByteArrayOutputStream out = new ByteArrayOutputStream();
            Thumbnails.of(file.getInputStream())
                .size(1200, 1200)
                .keepAspectRatio(true)
                .outputFormat("jpg")
                .outputQuality(0.86)
                .toOutputStream(out);
            return new ProcessedImage(out.toByteArray(), "image/jpeg");
        } catch (Exception e) {
            return new ProcessedImage(file.getBytes(), originalContentType);
        }
    }

    private String resolveExtension(String contentType) {
        return switch (contentType.toLowerCase()) {
            case "image/png" -> ".png";
            case "image/webp" -> ".webp";
            default -> ".jpg";
        };
    }

    private String storeLocally(String fileName, byte[] bytes) throws IOException {
        Path uploadPath = Paths.get(uploadDir);
        if (!Files.exists(uploadPath)) {
            Files.createDirectories(uploadPath);
        }
        Files.write(uploadPath.resolve(fileName), bytes);
        return "/uploads/" + fileName;
    }

    private String uploadToR2(String key, byte[] bytes, String contentType) throws IOException {
        String objectKey = "watches/" + key;
        URI targetUri = URI.create(stripTrailingSlash(r2Endpoint) + "/" + r2Bucket + "/" + objectKey);
        try {
            HttpRequest request = signRequest("PUT", targetUri, bytes, "image/jpeg".equalsIgnoreCase(contentType) ? "image/jpeg" : contentType);
            HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() < 200 || response.statusCode() >= 300) {
                log.error("R2 upload failed for {}: HTTP {} - {}", objectKey, response.statusCode(), response.body());
                throw new IOException("R2 upload failed with HTTP " + response.statusCode());
            }
            String basePublic = !r2PublicUrl.isBlank()
                ? stripTrailingSlash(r2PublicUrl)
                : stripTrailingSlash(r2Endpoint) + "/" + r2Bucket;
            return basePublic + "/" + objectKey;
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw new IOException("R2 upload interrupted", e);
        }
    }

    private void deleteFromR2(String objectKey) {
        URI targetUri = URI.create(stripTrailingSlash(r2Endpoint) + "/" + r2Bucket + "/" + objectKey);
        try {
            HttpRequest request = signRequest("DELETE", targetUri, new byte[0], null);
            httpClient.send(request, HttpResponse.BodyHandlers.discarding());
        } catch (Exception e) {
            log.warn("Failed to delete R2 object {}: {}", objectKey, e.getMessage());
        }
    }

    private HttpRequest signRequest(String method, URI uri, byte[] payload, String contentType) {
        try {
            ZonedDateTime now = ZonedDateTime.now(ZoneOffset.UTC);
            String amzDate = AMZ_DATE.format(now);
            String dateStamp = DATE_STAMP.format(now);
            String host = uri.getHost() + (uri.getPort() > 0 ? ":" + uri.getPort() : "");
            String payloadHash = sha256Hex(payload);

            String canonicalHeaders = "host:" + host + "\n"
                + "x-amz-content-sha256:" + payloadHash + "\n"
                + "x-amz-date:" + amzDate + "\n";
            String signedHeaders = "host;x-amz-content-sha256;x-amz-date";

            String canonicalRequest = method + "\n"
                + uri.getRawPath() + "\n\n"
                + canonicalHeaders + "\n"
                + signedHeaders + "\n"
                + payloadHash;

            String credentialScope = dateStamp + "/" + r2Region + "/s3/aws4_request";
            String stringToSign = "AWS4-HMAC-SHA256\n"
                + amzDate + "\n"
                + credentialScope + "\n"
                + sha256Hex(canonicalRequest.getBytes(StandardCharsets.UTF_8));

            byte[] signingKey = getSignatureKey(r2SecretAccessKey, dateStamp, r2Region, "s3");
            String signature = HexFormat.of().formatHex(hmacSha256(signingKey, stringToSign));

            String authorization = "AWS4-HMAC-SHA256 Credential=" + r2AccessKeyId + "/" + credentialScope
                + ", SignedHeaders=" + signedHeaders
                + ", Signature=" + signature;

            // Do NOT set "Host" explicitly — java.net.http.HttpClient treats it as a
            // restricted header and automatically sends the exact host derived from uri.
            HttpRequest.Builder builder = HttpRequest.newBuilder(uri)
                .timeout(Duration.ofSeconds(20))
                .header("x-amz-content-sha256", payloadHash)
                .header("x-amz-date", amzDate)
                .header("Authorization", authorization);

            if (contentType != null) {
                builder.header("Content-Type", contentType);
            }
            if ("PUT".equals(method)) {
                builder.PUT(HttpRequest.BodyPublishers.ofByteArray(payload));
            } else {
                builder.method(method, HttpRequest.BodyPublishers.noBody());
            }
            return builder.build();
        } catch (Exception e) {
            throw new RuntimeException("Failed to sign R2 request", e);
        }
    }

    private static String stripTrailingSlash(String s) {
        return s.endsWith("/") ? s.substring(0, s.length() - 1) : s;
    }

    private static String sha256Hex(byte[] data) throws Exception {
        MessageDigest md = MessageDigest.getInstance("SHA-256");
        return HexFormat.of().formatHex(md.digest(data));
    }

    private static byte[] hmacSha256(byte[] key, String data) throws Exception {
        Mac mac = Mac.getInstance("HmacSHA256");
        mac.init(new SecretKeySpec(key, "HmacSHA256"));
        return mac.doFinal(data.getBytes(StandardCharsets.UTF_8));
    }

    private static byte[] getSignatureKey(String key, String dateStamp, String region, String service) throws Exception {
        byte[] kDate = hmacSha256(("AWS4" + key).getBytes(StandardCharsets.UTF_8), dateStamp);
        byte[] kRegion = hmacSha256(kDate, region);
        byte[] kService = hmacSha256(kRegion, service);
        return hmacSha256(kService, "aws4_request");
    }
}
