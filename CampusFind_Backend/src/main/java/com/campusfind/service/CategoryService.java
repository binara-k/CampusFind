package com.campusfind.service;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import com.campusfind.entity.Category;
import com.campusfind.repository.CategoryRepository;

@Service
public class CategoryService {

    @Autowired
    private CategoryRepository categoryRepository;

    public Category createCategory(Category category) {

        if (categoryRepository.findByCategoryName(category.getCategoryName()).isPresent()) {
            throw new RuntimeException("Category already exists.");
        }

        return categoryRepository.save(category);
    }

    public List<Category> getAllCategories() {
        return categoryRepository.findAll();
    }

    public Category getCategoryById(Integer id) {
        return categoryRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Category not found."));
    }

    public Category updateCategory(Integer id, Category updatedCategory) {

        Category category = getCategoryById(id);

        category.setCategoryName(updatedCategory.getCategoryName());
        category.setDescription(updatedCategory.getDescription());

        return categoryRepository.save(category);
    }

    public void deleteCategory(Integer id) {

        if (!categoryRepository.existsById(id)) {
            throw new RuntimeException("Category not found.");
        }

        categoryRepository.deleteById(id);
    }
}