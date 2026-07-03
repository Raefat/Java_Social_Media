package com.socialmedia.dto;

import jakarta.validation.constraints.*;
import java.time.Instant;
import java.util.List;

/** All API DTOs as nested records. */
public final class Dtos {
    private Dtos() {}

    // ---- auth ----
    public record RegisterRequest(
            @NotBlank @Size(min = 3, max = 30) @Pattern(regexp = "^[a-zA-Z0-9_.]+$",
                    message = "username may only contain letters, digits, _ and .") String username,
            @NotBlank @Email String email,
            @NotBlank @Size(min = 6, max = 100) String password,
            @NotBlank @Size(max = 60) String fullName) {}

    public record LoginRequest(@NotBlank String username, @NotBlank String password) {}

    public record AuthResponse(String token, UserDto user) {}

    // ---- users ----
    public record UserDto(Long id, String username, String fullName, String bio, String avatarUrl) {}

    /** friendshipStatus: SELF | NONE | FRIENDS | PENDING_SENT | PENDING_RECEIVED */
    public record ProfileDto(UserDto user, long postCount, long friendCount, String friendshipStatus) {}

    public record UpdateProfileRequest(@NotBlank @Size(max = 60) String fullName,
                                       @Size(max = 300) String bio,
                                       String avatarUrl) {}

    // ---- posts ----
    public record CreatePostRequest(@Size(max = 5000) String content, String imageUrl, Long sharedPostId) {}

    public record PostDto(Long id, UserDto author, String content, String imageUrl,
                          PostDto sharedPost, Instant createdAt,
                          long likeCount, long commentCount, long shareCount, boolean likedByMe) {}

    public record CreateCommentRequest(@NotBlank @Size(max = 2000) String content) {}

    public record CommentDto(Long id, UserDto author, String content, Instant createdAt) {}

    public record LikeResponse(boolean liked, long likeCount) {}

    // ---- friends ----
    public record FriendRequestDto(Long friendshipId, UserDto requester, Instant createdAt) {}

    // ---- chat ----
    public record SendMessageRequest(@NotNull Long recipientId, @NotBlank @Size(max = 3000) String content) {}

    public record MessageDto(Long id, Long senderId, Long recipientId, String content,
                             Instant createdAt, boolean read) {}

    public record ConversationDto(UserDto partner, String lastMessage, Instant lastAt, long unreadCount) {}

    // ---- misc ----
    public record PageDto<T>(List<T> items, int page, boolean hasMore) {}

    public record FileUploadResponse(String url) {}

    public record ErrorResponse(String message) {}
}
