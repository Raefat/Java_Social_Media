package com.socialmedia.repository;

import com.socialmedia.entity.Post;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Collection;

public interface PostRepository extends JpaRepository<Post, Long> {

    @Query("select p from Post p where p.author.id in :authorIds order by p.createdAt desc")
    Page<Post> findFeed(@Param("authorIds") Collection<Long> authorIds, Pageable pageable);

    Page<Post> findByAuthorIdOrderByCreatedAtDesc(Long authorId, Pageable pageable);

    long countByAuthorId(Long authorId);

    long countBySharedPostId(Long postId);

    @Modifying
    @Query("update Post p set p.sharedPost = null where p.sharedPost.id = :postId")
    void detachShares(@Param("postId") Long postId);
}
