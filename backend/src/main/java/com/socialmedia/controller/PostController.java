package com.socialmedia.controller;

import com.socialmedia.dto.Dtos;
import com.socialmedia.service.PostService;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;

import java.security.Principal;
import java.util.List;

@RestController
@RequestMapping("/api/posts")
public class PostController {

    private final PostService postService;

    public PostController(PostService postService) {
        this.postService = postService;
    }

    @PostMapping
    public Dtos.PostDto create(@Valid @RequestBody Dtos.CreatePostRequest req, Principal principal) {
        return postService.create(principal.getName(), req);
    }

    @GetMapping("/feed")
    public Dtos.PageDto<Dtos.PostDto> feed(@RequestParam(defaultValue = "0") int page,
                                           @RequestParam(defaultValue = "10") int size,
                                           Principal principal) {
        return postService.feed(principal.getName(), page, Math.min(size, 50));
    }

    @GetMapping("/user/{userId}")
    public Dtos.PageDto<Dtos.PostDto> userPosts(@PathVariable Long userId,
                                                @RequestParam(defaultValue = "0") int page,
                                                @RequestParam(defaultValue = "10") int size,
                                                Principal principal) {
        return postService.userPosts(userId, principal.getName(), page, Math.min(size, 50));
    }

    @PostMapping("/{id}/like")
    public Dtos.LikeResponse toggleLike(@PathVariable Long id, Principal principal) {
        return postService.toggleLike(id, principal.getName());
    }

    @GetMapping("/{id}/comments")
    public List<Dtos.CommentDto> comments(@PathVariable Long id) {
        return postService.getComments(id);
    }

    @PostMapping("/{id}/comments")
    public Dtos.CommentDto addComment(@PathVariable Long id,
                                      @Valid @RequestBody Dtos.CreateCommentRequest req,
                                      Principal principal) {
        return postService.addComment(id, principal.getName(), req);
    }

    @DeleteMapping("/{id}")
    public void delete(@PathVariable Long id, Principal principal) {
        postService.delete(id, principal.getName());
    }
}
