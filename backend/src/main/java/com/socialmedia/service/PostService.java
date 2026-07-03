package com.socialmedia.service;

import com.socialmedia.dto.Dtos;
import com.socialmedia.entity.Comment;
import com.socialmedia.entity.Post;
import com.socialmedia.entity.PostLike;
import com.socialmedia.entity.User;
import com.socialmedia.exception.ApiException;
import com.socialmedia.repository.CommentRepository;
import com.socialmedia.repository.PostLikeRepository;
import com.socialmedia.repository.PostRepository;
import com.socialmedia.repository.FriendshipRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.List;

@Service
public class PostService {

    private final PostRepository postRepository;
    private final CommentRepository commentRepository;
    private final PostLikeRepository postLikeRepository;
    private final FriendshipRepository friendshipRepository;
    private final UserService userService;

    public PostService(PostRepository postRepository, CommentRepository commentRepository,
                       PostLikeRepository postLikeRepository, FriendshipRepository friendshipRepository,
                       UserService userService) {
        this.postRepository = postRepository;
        this.commentRepository = commentRepository;
        this.postLikeRepository = postLikeRepository;
        this.friendshipRepository = friendshipRepository;
        this.userService = userService;
    }

    @Transactional
    public Dtos.PostDto create(String username, Dtos.CreatePostRequest req) {
        boolean empty = (req.content() == null || req.content().isBlank())
                && req.imageUrl() == null && req.sharedPostId() == null;
        if (empty) throw ApiException.badRequest("Post cannot be empty");

        User author = userService.getByUsername(username);
        Post post = new Post();
        post.setAuthor(author);
        post.setContent(req.content() == null ? "" : req.content().trim());
        post.setImageUrl(req.imageUrl());
        if (req.sharedPostId() != null) {
            Post target = postRepository.findById(req.sharedPostId())
                    .orElseThrow(() -> ApiException.notFound("Post to share not found"));
            // sharing a share points at the original post
            post.setSharedPost(target.getSharedPost() != null ? target.getSharedPost() : target);
        }
        return toDto(postRepository.save(post), author.getId());
    }

    @Transactional(readOnly = true)
    public Dtos.PageDto<Dtos.PostDto> feed(String username, int page, int size) {
        User me = userService.getByUsername(username);
        List<Long> authorIds = new ArrayList<>(friendshipRepository.findFriendIds(me.getId()));
        authorIds.add(me.getId());
        Page<Post> posts = postRepository.findFeed(authorIds, PageRequest.of(page, size));
        return toPageDto(posts, me.getId(), page);
    }

    @Transactional(readOnly = true)
    public Dtos.PageDto<Dtos.PostDto> userPosts(Long userId, String currentUsername, int page, int size) {
        User me = userService.getByUsername(currentUsername);
        Page<Post> posts = postRepository.findByAuthorIdOrderByCreatedAtDesc(userId, PageRequest.of(page, size));
        return toPageDto(posts, me.getId(), page);
    }

    @Transactional
    public Dtos.LikeResponse toggleLike(Long postId, String username) {
        User me = userService.getByUsername(username);
        Post post = postRepository.findById(postId)
                .orElseThrow(() -> ApiException.notFound("Post not found"));
        boolean liked;
        PostLike existing = postLikeRepository.findByPostIdAndUserId(postId, me.getId()).orElse(null);
        if (existing != null) {
            postLikeRepository.delete(existing);
            liked = false;
        } else {
            PostLike like = new PostLike();
            like.setPost(post);
            like.setUser(me);
            postLikeRepository.save(like);
            liked = true;
        }
        return new Dtos.LikeResponse(liked, postLikeRepository.countByPostId(postId));
    }

    @Transactional
    public Dtos.CommentDto addComment(Long postId, String username, Dtos.CreateCommentRequest req) {
        User me = userService.getByUsername(username);
        Post post = postRepository.findById(postId)
                .orElseThrow(() -> ApiException.notFound("Post not found"));
        Comment comment = new Comment();
        comment.setPost(post);
        comment.setAuthor(me);
        comment.setContent(req.content().trim());
        commentRepository.save(comment);
        return new Dtos.CommentDto(comment.getId(), UserService.toDto(me), comment.getContent(), comment.getCreatedAt());
    }

    @Transactional(readOnly = true)
    public List<Dtos.CommentDto> getComments(Long postId) {
        return commentRepository.findByPostIdOrderByCreatedAtAsc(postId).stream()
                .map(c -> new Dtos.CommentDto(c.getId(), UserService.toDto(c.getAuthor()),
                        c.getContent(), c.getCreatedAt()))
                .toList();
    }

    @Transactional
    public void delete(Long postId, String username) {
        User me = userService.getByUsername(username);
        Post post = postRepository.findById(postId)
                .orElseThrow(() -> ApiException.notFound("Post not found"));
        if (!post.getAuthor().getId().equals(me.getId())) {
            throw ApiException.forbidden("You can only delete your own posts");
        }
        commentRepository.deleteByPostId(postId);
        postLikeRepository.deleteByPostId(postId);
        postRepository.detachShares(postId);
        postRepository.delete(post);
    }

    private Dtos.PageDto<Dtos.PostDto> toPageDto(Page<Post> posts, Long currentUserId, int page) {
        List<Dtos.PostDto> items = posts.getContent().stream()
                .map(p -> toDto(p, currentUserId))
                .toList();
        return new Dtos.PageDto<>(items, page, posts.hasNext());
    }

    private Dtos.PostDto toDto(Post p, Long currentUserId) {
        Dtos.PostDto shared = null;
        if (p.getSharedPost() != null) {
            Post s = p.getSharedPost();
            shared = new Dtos.PostDto(s.getId(), UserService.toDto(s.getAuthor()), s.getContent(),
                    s.getImageUrl(), null, s.getCreatedAt(), 0, 0, 0, false);
        }
        return new Dtos.PostDto(
                p.getId(),
                UserService.toDto(p.getAuthor()),
                p.getContent(),
                p.getImageUrl(),
                shared,
                p.getCreatedAt(),
                postLikeRepository.countByPostId(p.getId()),
                commentRepository.countByPostId(p.getId()),
                postRepository.countBySharedPostId(p.getId()),
                postLikeRepository.existsByPostIdAndUserId(p.getId(), currentUserId));
    }
}
